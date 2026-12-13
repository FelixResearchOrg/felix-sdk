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
