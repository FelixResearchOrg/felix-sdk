"""Exercise customer workflows with synthetic payloads and no external services."""

import base64
import hmac
import io
import json
import math
import struct
import time
import unittest
from threading import Event
from unittest.mock import patch

from felix_sdk import Client, ResultError, SubmissionError, WebhookError, verify_webhook

JOB = {
    "id": "j",
    "run": 2,
    "kind": "embedding",
    "status": "completed_with_errors",
    "parts_done": 3,
    "part_count": 3,
}
LINKS = [
    {"file": name, "run": 2, "url": "https://files.example.org/" + name}
    for name in ("document_json", "vectors")
]


def redirect(link):
    """Model a result response without exposing any real signed URLs."""
    return {
        "body": None,
        "headers": {"location": link["url"], "x-felix-run": str(link["run"])},
    }


class TestWorkflows(unittest.TestCase):
    def setUp(self):
        """Use a fresh client to avoid shared state between scenarios."""
        self.client = Client(base_url="https://api.example.org", token="example")
        self.jobs = self.client.jobs

    @patch("felix_sdk._submission.upload_source")
    def test_inputs_and_uncertain_response(self, upload):
        """Preserve input ordering and the generated key if the create response is lost."""
        args = {"project_id": "p", "kind": "embedding"}
        with (
            patch.object(self.jobs, "_warm"),
            patch.object(self.jobs, "_create") as create,
        ):
            for texts in (["a\nb"], [""], [], ["a", " "]):
                with self.assertRaises(ValueError):
                    self.jobs.create(**args, texts=texts)
            create.assert_not_called()
            create.return_value = {
                "job": {"status": "awaiting_upload", "id": "j"},
                "upload": {},
            }
            sent = []
            upload.side_effect = lambda form, source: sent.append(source.getvalue())
            self.jobs.create(**args, texts=["é", " B ", "é"])
            source = io.BytesIO(b"sample")
            self.jobs.create(**args, file=source)
            self.assertFalse(source.closed)
            self.assertEqual(sent, ["é\n B \né".encode(), b"sample"])
            create.side_effect = OSError()
            with self.assertRaises(SubmissionError) as error:
                self.jobs.create(**args, file=b"abc")
            self.assertEqual(
                error.exception.idempotency_key,
                create.call_args.kwargs["payload"]["idempotency_key"],
            )

    def test_no_result_file(self):
        """Indexing and unsuccessful jobs return metadata without fetching files."""
        for kind, status, outcome in (
            ("indexing", "completed", "complete"),
            ("ocr", "failed", "unsuccessful"),
        ):
            job = {**JOB, "kind": kind, "status": status}
            updates = []
            with (
                patch.object(self.jobs, "_get", return_value=job),
                patch.object(self.jobs, "get_result") as read,
            ):
                result = self.jobs.result("j", on_progress=updates.append)
                self.assertEqual(result.outcome, outcome)
                self.assertEqual(result.job, job)
                self.assertEqual(updates, [job])
                read.assert_not_called()

    @patch("felix_sdk._results._download")
    def test_partial_and_stale_results(self, download):
        """A missing row keeps its place and stale links never reach storage."""
        matrix = (
            b"\x93NUMPY\x01\x00\x76\x00"
            + b"{'descr': '<f4', 'fortran_order': False, 'shape': (3, 2), }".ljust(117)
            + b"\n"
            + struct.pack("<6f", 1, 2, math.nan, math.nan, 3, 4)
        )
        summary = {
            "dimensions": 2,
            "line_count": 3,
            "model": "felix-embed-1",
            "missing": [{"first_line": 2, "line_count": 1, "reason": None}],
        }
        download.side_effect = [json.dumps(summary).encode(), matrix]
        with (
            patch.object(self.jobs, "_get", return_value=JOB),
            patch.object(
                self.jobs, "get_result", side_effect=[redirect(link) for link in LINKS]
            ) as links,
        ):
            self.assertEqual(self.jobs.get("j"), self.jobs.get(params={"job_id": "j"}))
            answer = self.jobs.result("j")
            self.assertEqual(answer.outcome, "partial")
            self.assertTrue(math.isnan(answer.vectors[1][0]))
            self.assertEqual(list(answer.vectors[2]), [3.0, 4.0])
            self.assertEqual(answer.summary, summary)
            self.assertEqual(
                [call.kwargs["query"]["output"] for call in links.call_args_list],
                ["json", "vectors"],
            )
            links.side_effect = [redirect({**LINKS[0], "run": 1})]
            with self.assertRaises(ResultError):
                self.jobs.result("j")
            self.assertEqual(download.call_count, 2)

    @patch("felix_sdk._results._download")
    def test_ocr_and_cancel(self, download):
        """Deliver both formats. A stopped wait makes no further requests."""
        download.side_effect = [
            b'{"pages":[],"failed":[{"page":2,"reason":"unreadable"}]}',
            b"# Heading",
        ]
        with (
            patch.object(self.jobs, "_get", return_value={**JOB, "kind": "ocr"}) as get,
            patch.object(
                self.jobs,
                "get_result",
                side_effect=[
                    redirect(LINKS[0]),
                    redirect(
                        {**LINKS[1], "url": "https://files.example.org/document.md"}
                    ),
                ],
            ),
        ):
            result = self.jobs.result("j")
            self.assertEqual(result.document["failed"][0]["page"], 2)
            self.assertIsNone(result.markdown)
            self.assertEqual(download.call_count, 1)
            result = self.jobs.result("j", output="markdown")
            self.assertIsNone(result.document)
            self.assertEqual(result.markdown, "# Heading")
            cancel = Event()
            cancel.set()
            with self.assertRaises(ResultError):
                self.jobs.result("j", cancel=cancel)
            self.assertEqual(get.call_count, 2)

    @patch("felix_sdk._http.Transport.request")
    def test_pages(self, request):
        """A lazy iterator retains the project and never reads ahead."""
        request.side_effect = [
            {"items": [1, 2], "next_cursor": "next"},
            {"items": [3], "next_cursor": None},
        ]
        it = self.jobs.iterate(project_id="p", limit=2)
        request.assert_not_called()
        self.assertEqual(next(it), 1)
        self.assertEqual(request.call_count, 1)
        self.assertEqual(list(it), [2, 3])
        self.assertEqual(
            request.call_args.kwargs["query"],
            {"limit": "2", "cursor": "next", "project_id": "p"},
        )

    def test_delivery(self):
        """Validate timestamp, raw bytes and rotation without needing a client."""
        key = bytes(range(32))
        secret = "whsec_" + base64.b64encode(key).decode()
        body = b'{"type":"job.ended","timestamp":"2026-12-14T00:00:00Z","data":{"job_id":"019afc3e-8c4b-7d2a-9f3e-2b6c1d0e4f5b","outcome":"failed"}}'
        for delta in (0, -305):
            stamp = str(int(time.time()) + delta)
            mac = hmac.digest(key, f"delivery.{stamp}.".encode() + body, "sha256")
            headers = {
                "Webhook-Id": "delivery",
                "Webhook-Timestamp": stamp,
                "Webhook-Signature": "v1,bad v1," + base64.b64encode(mac).decode(),
            }
            if delta == 0:
                self.assertEqual(
                    verify_webhook(body, headers, secret)["id"], "delivery"
                )
                with self.assertRaises(WebhookError):
                    verify_webhook(body + b" ", headers, secret)
            else:
                with self.assertRaises(WebhookError):
                    verify_webhook(body, headers, secret)
