"""Read completed outputs and follow active jobs without restarting work."""

from __future__ import annotations

import http.client
import json
import math
import random
import sys
from abc import abstractmethod
from array import array
from collections.abc import Callable, Generator
from dataclasses import dataclass
from threading import Event
from time import monotonic
from typing import Any, Literal, TypeVar, overload
from urllib.parse import urlsplit

from . import types as t
from ._http import FelixError, read_deadline

T = TypeVar("T")


class ResultError(Exception):
    """Reading failed or stopped locally. The job can be inspected by ID."""

    def __init__(self, job_id: str, message: str, run: int | None = None) -> None:
        super().__init__(message)
        self.job_id = job_id
        self.run = run


@dataclass(frozen=True)
class JobResult:
    """Completed files and any partial failures, alongside the final job."""

    job: t.Job
    outcome: Literal["complete", "partial", "unsuccessful"]
    document: t.Document | None = None
    markdown: str | None = None
    summary: t.EmbeddingDocument | None = None
    vectors: list[memoryview[Any]] | None = None

    @property
    def kind(self) -> str:
        """Return the job kind shared by the files."""
        return self.job["kind"]


def _matrix(data: bytes, summary: t.EmbeddingDocument) -> list[memoryview[Any]]:
    """Read only Felix's NumPy v1 float32 matrix. Row views retain missing NaNs."""
    width, rows = summary["dimensions"], summary["line_count"]
    offset = 10 + int.from_bytes(data[8:10], "little")
    header = f"{{'descr': '<f4', 'fortran_order': False, 'shape': ({rows}, {width}), }}"
    if (
        data[:8] != b"\x93NUMPY\x01\x00"
        or type(width) is not int
        or type(rows) is not int
        or width <= 0
        or not 1 <= rows <= 10000
        or data[10:offset].strip() != header.encode()
        or len(data) != offset + rows * width * 4
    ):
        raise ValueError("Invalid vector matrix")
    values = memoryview(data)[offset:].cast("f")
    if sys.byteorder == "big":
        native = array("f", values)
        native.byteswap()
        values = memoryview(native)
    return [values[i * width : (i + 1) * width] for i in range(rows)]


def download(
    link: t.JobDownload, run: int | None, *, timeout: float = 120
) -> Generator[bytes, None, None]:
    """Stream a requested file only if its run matches the observed job."""
    if link["run"] != run:
        raise ValueError("Download from a different run")
    yield from _chunks(link["url"], timeout)


def _download(url: str, remaining: float) -> bytes:
    """Collect a selected output for decoding."""
    return b"".join(_chunks(url, remaining))


def _chunks(url: str, remaining: float) -> Generator[bytes, None, None]:
    """Use a separate credential-free HTTPS connection, without redirects."""
    dest = urlsplit(url)
    if dest.scheme != "https" or not dest.hostname or dest.username is not None:
        raise ValueError("Invalid storage URL")
    conn = http.client.HTTPSConnection(dest.netloc, timeout=remaining)
    try:
        conn.request(
            "GET", (dest.path or "/") + ("?" + dest.query if dest.query else "")
        )
        response = conn.getresponse()
        if response.status != 200:
            raise FelixError(response.status)
        while chunk := response.read(65536):
            yield chunk
    finally:
        conn.close()


class JobReads:
    """Convenience methods over generated calls, shared by every client instance."""

    _ticket: Callable[[], t.RealtimeTicket]
    _realtime_url: str | None

    @abstractmethod
    def _get(self, *, params: t.JobsGetParams) -> t.Job: ...
    @abstractmethod
    def get_result(
        self,
        *,
        params: t.JobsGetResultParams,
        query: t.JobsGetResultQuery | None = None,
    ) -> t.JobsGetResultResponse: ...

    @overload
    def get(self, job_id: str) -> t.Job: ...
    @overload
    def get(self, *, params: t.JobsGetParams) -> t.Job: ...
    def get(
        self, job_id: str | None = None, *, params: t.JobsGetParams | None = None
    ) -> t.Job:
        """Check a job once by ID or with the original params form."""
        if job_id is not None and params is None:
            return self._get(params={"job_id": job_id})
        if job_id is None and params is not None:
            return self._get(params=params)
        raise TypeError("Provide a job ID or params")

    def watch(self, job_id: str) -> Generator[t.Job, None, None]:
        """Follow changes until the job ends. Closing the iterator closes the connection."""
        from ._watch import watch

        return watch(job_id, self._realtime_url, self._ticket, self.get)

    def result(
        self,
        job_id: str,
        *,
        output: Literal["json", "markdown"] = "json",
        timeout: float = 300,
        cancel: Event | None = None,
        on_progress: Callable[[t.Job], None] | None = None,
    ) -> JobResult:
        """Wait for a job and read its output. Never retries processing or cancels a job."""
        if output not in ("json", "markdown"):
            raise ValueError("Expected json or markdown")
        if not math.isfinite(timeout) or timeout <= 0:
            raise ValueError("Expected a positive timeout")
        deadline = monotonic() + timeout
        stop = cancel or Event()

        def remaining() -> float:
            """Apply the same deadline between every request and during backoff."""
            if stop.is_set():
                raise ResultError(job_id, "Stopped waiting for the job")
            left = deadline - monotonic()
            if left <= 0:
                raise ResultError(job_id, "Timed out waiting for the job")
            return left

        def read(call: Callable[[], T]) -> T:
            """Retry safe reads only, including a service-specified delay when present."""
            for attempt in range(3):
                remaining()
                token = read_deadline.set(deadline)
                try:
                    return call()
                except FelixError as exc:
                    if attempt == 2 or exc.status not in (429, 502, 503, 504):
                        raise
                    delay = (
                        exc.problem["retry_after"]
                        if exc.problem
                        and exc.problem["code"] == "rate_limited"
                        and "retry_after" in exc.problem
                        else 0
                    )
                finally:
                    read_deadline.reset(token)
                stop.wait(min(remaining(), max(delay, 0.5 * 2**attempt)))
            raise AssertionError("unreachable")

        previous = None
        delay = 0.5
        while True:
            job = read(lambda: self.get(job_id))
            current = (job["run"], job["status"], job["parts_done"], job["part_count"])
            if previous != current:
                if on_progress:
                    on_progress(job)
                previous = current
                delay = 0.5
            remaining()
            if job["status"] not in t.ACTIVE_STATUSES:
                break
            stop.wait(min(remaining(), delay * random.uniform(0.9, 1.1)))
            delay = min(5, delay * 2)
        if job["status"] not in ("completed", "completed_with_errors"):
            return JobResult(job, "unsuccessful")
        outcome: Literal["complete", "partial"] = (
            "complete" if job["status"] == "completed" else "partial"
        )
        if job["kind"] == "indexing":
            return JobResult(job, outcome)
        if job["kind"] != "ocr" and output == "markdown":
            raise ResultError(job_id, "Markdown requires an OCR job", job["run"])

        def resolve(name: Literal["json", "markdown", "vectors"]) -> str:
            """Accept only the signed location for the job snapshot just observed."""
            reply = read(
                lambda: self.get_result(
                    params={"job_id": job_id}, query={"output": name}
                )
            )
            headers = reply["headers"]
            if not headers.get("location") or headers.get("x-felix-run") != str(
                job["run"]
            ):
                raise ResultError(
                    job_id, "Result missing or from a different run", job["run"]
                )
            return headers["location"]

        for attempt in range(2):
            location = resolve(output)
            vectors_url = resolve("vectors") if job["kind"] == "embedding" else None
            try:
                if output == "markdown":
                    return JobResult(
                        job,
                        outcome,
                        markdown=_download(location, remaining()).decode(),
                    )
                doc = json.loads(_download(location, remaining()))
                remaining()
                if vectors_url is None:
                    if not isinstance(doc["pages"], list) or not isinstance(
                        doc["failed"], list
                    ):
                        raise TypeError
                    return JobResult(job, outcome, document=doc)
                if not isinstance(doc["missing"], list):
                    raise TypeError
                data = _download(vectors_url, remaining())
                remaining()
                return JobResult(job, outcome, summary=doc, vectors=_matrix(data, doc))
            except (
                FelixError,
                http.client.HTTPException,
                OSError,
                KeyError,
                TypeError,
                ValueError,
            ) as exc:
                if (
                    attempt == 0
                    and isinstance(exc, FelixError)
                    and exc.status in (401, 403)
                ):
                    continue
                remaining()
                raise ResultError(
                    job_id, "Could not download or decode the result", job["run"]
                ) from None
        raise AssertionError("unreachable")


def progress(job: t.Job) -> dict[str, bool | int | None]:
    """Report completion separately from the fraction of parts processed."""
    count = job["part_count"]
    return {
        "done": job["status"] not in t.ACTIVE_STATUSES,
        "successful": job["status"] == "completed",
        "partial": job["status"] == "completed_with_errors",
        "percent": 100 * job["parts_done"] // count if count else None,
    }
