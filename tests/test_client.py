"""Verify the wire contract without provider access."""

import unittest
from unittest.mock import patch

from felix_sdk import Client, FelixError


class TestClient(unittest.TestCase):
    @patch("felix_sdk._http.http.client.HTTPSConnection")
    def test_path_query_and_problem(self, connection):
        """Preserve the opaque cursor and never automatically resend a failed request."""
        response = connection.return_value.getresponse.return_value
        response.status = 429
        response.read.return_value = b'{"code":"rate_limited"}'
        client = Client(base_url="https://api.example.org", token="test")
        with self.assertRaises(FelixError) as failure:
            client.jobs.list(query={"limit": "20", "cursor": "a_b"})
        self.assertEqual(failure.exception.problem["code"], "rate_limited")
        connection.return_value.request.assert_called_once_with(
            "GET",
            "/v1/jobs?limit=20&cursor=a_b",
            None,
            {"Authorization": "Bearer test", "User-Agent": "felix-sdk-python"},
        )

    @patch("felix_sdk._http.http.client.HTTPSConnection")
    def test_result_headers(self, connection):
        """Expose progress or a signed target without following redirects with credentials."""
        response = connection.return_value.getresponse.return_value
        response.status = 202
        response.read.return_value = b'{"status":"running"}'
        response.getheader.side_effect = {"retry-after": "2"}.get
        client = Client(base_url="https://api.example.org", token="test")
        pending = client.jobs.get_result(params={"job_id": "j"})
        self.assertEqual(pending["headers"]["retry-after"], "2")
        self.assertEqual(pending["body"]["status"], "running")
        response.status = 303
        response.read.return_value = b""
        response.getheader.side_effect = {
            "location": "https://files.example.org/f",
            "x-felix-run": "1",
        }.get
        ready = client.jobs.get_result(
            params={"job_id": "j"}, query={"output": "markdown"}
        )
        self.assertIsNone(ready["body"])
        self.assertEqual(ready["headers"]["location"], "https://files.example.org/f")
        self.assertEqual(
            connection.return_value.request.call_args.args[1],
            "/v1/jobs/j/result?output=markdown",
        )
        self.assertEqual(connection.call_count, 2)
        response.status = 409
        response.read.return_value = b'{"code":"wrong_job_status"}'
        with self.assertRaises(FelixError) as error:
            client.jobs.get_result(params={"job_id": "j"})
        self.assertEqual(error.exception.code, "wrong_job_status")
