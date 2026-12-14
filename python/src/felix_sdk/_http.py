"""Shared transport for the generated API operations and direct form uploads."""

from __future__ import annotations

import http.client
import json
import secrets
from collections.abc import Mapping
from pathlib import Path
from typing import TYPE_CHECKING, Any, BinaryIO, cast
from urllib.parse import urlencode, urlsplit

if TYPE_CHECKING:
    from .types import Problem, UploadForm


class FelixError(Exception):
    """HTTP failure with an optional typed API problem and no request data in the message."""

    def __init__(self, status: int, problem: Problem | None = None) -> None:
        super().__init__(f"Felix returned HTTP {status}")
        self.status = status
        self.problem = problem


class Transport:
    """One request per operation. Never forward the bearer to a redirect or to storage."""

    def __init__(self, base_url: str, token: str, timeout: float) -> None:
        origin = urlsplit(base_url)
        if (
            origin.scheme != "https"
            or not origin.hostname
            or origin.username is not None
            or origin.path not in ("", "/")
            or origin.query
            or origin.fragment
            or not token.strip()
        ):
            raise ValueError("Expected an HTTPS origin and a bearer token")
        self.host, self.token, self.timeout = origin.netloc, token, timeout

    def request(
        self,
        method: str,
        path: str,
        params: Mapping[str, object] | None = None,
        query: Mapping[str, object] | None = None,
        payload: object = None,
    ) -> Any:
        """Serialize a single call. Preserve wire credit amounts as decimal strings."""
        for k, v in (params or {}).items():
            if (
                not isinstance(v, str)
                or not v
                or not v.isascii()
                or not v.replace("-", "").isalnum()
            ):
                raise ValueError(f"Invalid path parameter {k}")
        path = path.format(**(params or {}))
        if query:
            path += "?" + urlencode(query)
        headers = {"User-Agent": "felix-sdk-python", "Authorization": "Bearer " + self.token}
        body = None
        if payload is not None:
            headers["Content-Type"] = "application/json"
            body = json.dumps(payload, allow_nan=False).encode()
        connection = http.client.HTTPSConnection(self.host, timeout=self.timeout)
        try:
            connection.request(method, path, body, headers)
            response = connection.getresponse()
            data = response.read()
            if not 200 <= response.status < 300:
                try:
                    obj = json.loads(data)
                except (ValueError, UnicodeError):
                    obj = None
                raise FelixError(
                    response.status,
                    cast("Problem", obj)
                    if isinstance(obj, dict) and "code" in obj
                    else None,
                )
            return None if response.status == 204 else json.loads(data)
        finally:
            connection.close()


def upload(form: UploadForm, path: str | Path, *, timeout: float = 120) -> None:
    """Stream a signed multipart upload without loading the complete file into memory."""
    with Path(path).open("rb") as source:
        upload_source(form, source, timeout=timeout)


def upload_source(form: UploadForm, source: BinaryIO, *, timeout: float = 120) -> None:
    """Send the same open file that the SDK validated before job creation."""
    url = urlsplit(form["url"])
    if url.scheme != "https" or not url.hostname or url.username is not None:
        raise ValueError("Expected an HTTPS upload URL")
    boundary = secrets.token_hex(24)
    prefix = bytearray()
    for key, value in form["fields"].items():
        if any(c in key for c in '\r\n"\\'):
            raise ValueError("Invalid form name")
        prefix.extend(
            f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'.encode()
        )
    prefix.extend(
        f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="file"\r\nContent-Type: application/octet-stream\r\n\r\n'.encode()
    )
    suffix = f"\r\n--{boundary}--\r\n".encode()
    size = source.seek(0, 2)
    if not 0 < size <= form["max_bytes"]:
        raise ValueError("File outside the signed size limit")
    source.seek(0)
    connection = http.client.HTTPSConnection(url.netloc, timeout=timeout)
    try:
        connection.putrequest(
            "POST", (url.path or "/") + ("?" + url.query if url.query else "")
        )
        connection.putheader(
            "Content-Type", "multipart/form-data; boundary=" + boundary
        )
        connection.putheader(
            "Content-Length", str(len(prefix) + size + len(suffix))
        )
        connection.endheaders(prefix)
        connection.send(source)
        connection.send(suffix)
        response = connection.getresponse()
        if not 200 <= response.status < 300:
            raise FelixError(response.status)
    finally:
        connection.close()
