"""Exercise file submission without a provider or real credentials."""

import tempfile
import unittest
from pathlib import Path
from threading import Event
from unittest.mock import patch

from felix_sdk import Client, FelixError, UploadError

FORM = {
    "url": "https://storage.example.org/upload",
    "max_bytes": 500,
    "fields": {"key": "example"},
}


class TestSubmission(unittest.TestCase):
    def setUp(self):
        """Give every submission its own file and client."""
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "notes.pdf"
        self.path.write_bytes(b"example")
        self.jobs = Client(base_url="https://api.example.org", token="test").jobs

    @patch("felix_sdk._http.http.client.HTTPSConnection")
    def test_ocr_and_embedding(self, connection):
        """Signed uploads carry the file, never the token. Failed hints are optional."""
        conn = connection.return_value
        conn.getresponse.return_value.status = 204
        for kind, model in (("ocr", "felix-ocr-1"), ("embedding", "felix-embed-1")):
            hinted = Event()

            def fail_hint(*, payload, kind=kind, hinted=hinted):
                """Prove submission survives an unavailable hint."""
                if payload == {"kind": kind, "project_id": "project"}:
                    hinted.set()
                raise FelixError(503)

            job = {"id": "j", "status": "awaiting_upload"}
            conn.reset_mock()
            with (
                patch.object(self.jobs, "hint", fail_hint),
                patch.object(
                    self.jobs, "_create", return_value={"job": job, "upload": FORM}
                ) as create,
            ):
                answer = self.jobs.create(
                    file=self.path,
                    project_id="project",
                    kind=kind,
                    idempotency_key="one",
                    **({"pages": "1-2"} if kind == "ocr" else {}),
                )
                self.assertTrue(hinted.wait(2))
            self.assertEqual(answer, job)
            payload = create.call_args.kwargs["payload"]
            self.assertEqual(payload["model"], model)
            self.assertEqual(payload["file_name"], self.path.name)
            self.assertEqual(payload["idempotency_key"], "one")
            self.assertEqual(payload.get("pages"), "1-2" if kind == "ocr" else None)
            conn.putrequest.assert_called_once_with("POST", "/upload")
            self.assertNotIn("Authorization", str(conn.putheader.call_args_list))
            self.assertEqual(conn.send.call_count, 2)

    @patch("felix_sdk._submission.upload_source", side_effect=FelixError(403))
    def test_recovery(self, upload):
        """A failed upload identifies the job. Never overwrite one already processing."""
        job = {"id": "j", "status": "awaiting_upload"}
        with (
            patch.object(self.jobs, "_warm"),
            patch.object(
                self.jobs, "_create", return_value={"job": job, "upload": FORM}
            ) as create,
        ):
            with self.assertRaises(UploadError) as error:
                self.jobs.create(file=self.path, project_id="p", kind="ocr")
            self.assertEqual(error.exception.job_id, "j")
            self.assertEqual(create.call_count, 1)
            job["status"] = "running"
            create.return_value = {"job": job, "upload": None}
            self.assertEqual(
                self.jobs.create(file=self.path, project_id="p", kind="ocr"), job
            )
            self.assertEqual(upload.call_count, 1)

    @patch("felix_sdk._http.Transport.request")
    def test_low_level_and_invalid_input(self, request):
        """Preserve the low-level form and reject invalid files before making requests."""
        self.path.write_bytes(b"")
        with self.assertRaises(ValueError):
            self.jobs.create(file=self.path, project_id="p", kind="embedding")
        with self.assertRaises(TypeError):
            self.jobs.create(file=self.path, kind="ocr")
        request.assert_not_called()
        request.return_value = {"upload": FORM}
        self.assertEqual(
            self.jobs.create(payload={"kind": "ocr"}), request.return_value
        )
        request.assert_called_once_with("POST", "/v1/jobs", payload={"kind": "ocr"})
