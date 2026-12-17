"""Exercise the documented Python facade without network or credentials."""

import unittest
from os import environ
from unittest.mock import patch
from felix_sdk import Felix


class TestFelix(unittest.TestCase):
    @patch.dict(
        environ,
        {
            "FELIX_API_KEY": "synthetic",
            "FELIX_PROJECT_ID": "one",
            "FELIX_BASE_URL": "https://api.example.org",
        },
        clear=True,
    )
    def test_defaults_and_calls(self):
        """Keep independent project defaults and only start requested jobs."""
        client = Felix()
        other = client.project("two")
        with patch.object(
            client.raw.jobs, "create", return_value={"id": "j"}
        ) as submit:
            self.assertEqual(client.embed("one"), "j")
            self.assertEqual(submit.call_args.kwargs["texts"], ["one"])
            self.assertEqual(other.ocr("test.pdf"), "j")
            self.assertEqual(submit.call_args.kwargs["project_id"], "two")
            client.embed(["one", "two", "one"])
            self.assertEqual(submit.call_args.kwargs["project_id"], "one")
            self.assertEqual(submit.call_args.kwargs["texts"], ["one", "two", "one"])
        with patch.object(
            client.raw.jobs._transport, "request", return_value={"id": "index"}
        ) as send:
            self.assertEqual(client.index("j", idempotency_key="k"), "index")
            send.assert_called_once_with(
                "POST",
                "/v1/jobs/{job_id}/index",
                params={"job_id": "j"},
                payload={"idempotency_key": "k"},
            )
            other.search("invoice", limit=3)
            self.assertEqual(
                send.call_args.kwargs["payload"],
                {"query": "invoice", "limit": 3, "project_id": "two"},
            )
            client.jobs.list(limit=25)
            self.assertEqual(
                send.call_args.kwargs["query"], {"limit": "25", "project_id": "one"}
            )
            client.jobs.retry("j")
            self.assertEqual(send.call_args.kwargs["params"], {"job_id": "j"})
            client.access()
            self.assertEqual(send.call_args.args, ("GET", "/v1/access"))
