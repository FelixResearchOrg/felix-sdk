"""Single-call submission for file jobs. Processing continues after upload."""

from __future__ import annotations

from collections.abc import Sequence
from contextlib import ExitStack
from http.client import HTTPException
from io import BytesIO
from pathlib import Path
from threading import BoundedSemaphore, Thread
from typing import BinaryIO, Literal, Protocol, overload
from uuid import uuid4

from . import types as t
from ._http import FelixError, upload_source

_hint_slots = BoundedSemaphore(2)


class SubmissionError(Exception):
    """Creation was not confirmed. Preserve the submission key without printing it."""

    stage = "create"

    def __init__(
        self,
        key: str,
        cause: Exception | None = None,
        message: str = "Job creation unconfirmed. Reuse the same key and inputs.",
    ) -> None:
        super().__init__(message)
        self.idempotency_key = key
        self.request_id = (
            cause.problem.get("request_id")
            if isinstance(cause, FelixError) and cause.problem
            else None
        )


class UploadError(SubmissionError):
    """The job exists, but its upload could not be confirmed."""

    stage = "upload"

    def __init__(self, job_id: str, key: str = "") -> None:
        super().__init__(
            key, message="File upload unconfirmed. Check the job before resubmitting."
        )
        self.job_id = job_id


def _lines(texts: Sequence[str]) -> BytesIO:
    """Encode one nonblank UTF-8 input per row, without splitting or reordering it."""
    if isinstance(texts, (bytes, str)) or not 1 <= len(texts) <= 10000:
        raise ValueError("Provide 1 to 10,000 texts")
    stream = BytesIO()
    for i, line in enumerate(texts):
        if (
            not isinstance(line, str)
            or not line.strip()
            or "\n" in line
            or "\r" in line
            or (i == 0 and line.startswith("\ufeff"))
        ):
            raise ValueError(f"Expected one nonblank UTF-8 line at texts[{i}]")
        if i:
            stream.write(b"\n")
        stream.write(line.encode())
        if stream.tell() > 200_000_000:
            raise ValueError("Texts exceed 200 MB")
    return stream


class JobSubmission(Protocol):
    """Use the same generated create and hint endpoints as low-level callers."""

    def _create(self, *, payload: t.JobInput) -> t.NewJob: ...
    def hint(self, *, payload: t.JobHint) -> None: ...

    def _warm(self, payload: t.JobHint) -> None:
        """Allow only a bounded number of best-effort hints. Never delay an upload."""
        if not _hint_slots.acquire(blocking=False):
            return

        def send() -> None:
            """The separate hint request must never affect the actual submission."""
            try:
                self.hint(payload=payload)
            except (FelixError, HTTPException, OSError, ValueError):
                return  # Hints are optional. Never log request details.
            finally:
                _hint_slots.release()

        try:
            Thread(target=send, daemon=True).start()
        except RuntimeError:
            _hint_slots.release()

    @overload
    def create(self, *, payload: t.JobInput) -> t.NewJob: ...

    @overload
    def create(
        self,
        *,
        file: str | Path | bytes | BinaryIO,
        project_id: str,
        kind: Literal["ocr"],
        idempotency_key: str | None = None,
        file_name: str | None = None,
        pages: str | None = None,
        index_when_done: bool | None = None,
    ) -> t.Job: ...

    @overload
    def create(
        self,
        *,
        texts: Sequence[str],
        project_id: str,
        kind: Literal["embedding"],
        idempotency_key: str | None = None,
        file_name: str | None = None,
    ) -> t.Job: ...

    @overload
    def create(
        self,
        *,
        file: str | Path | bytes | BinaryIO,
        project_id: str,
        kind: Literal["embedding"],
        idempotency_key: str | None = None,
        file_name: str | None = None,
    ) -> t.Job: ...

    def create(
        self,
        *,
        payload: t.JobInput | None = None,
        file: str | Path | bytes | BinaryIO | None = None,
        texts: Sequence[str] | None = None,
        project_id: str | None = None,
        kind: Literal["ocr", "embedding"] | None = None,
        idempotency_key: str | None = None,
        file_name: str | None = None,
        pages: str | None = None,
        index_when_done: bool | None = None,
    ) -> t.Job | t.NewJob:
        """Submit and upload a file, or pass payload alone to receive a signed form."""
        if payload is not None:
            if any(
                value is not None
                for value in (
                    file,
                    texts,
                    project_id,
                    kind,
                    idempotency_key,
                    file_name,
                    pages,
                    index_when_done,
                )
            ):
                raise TypeError("Pass payload alone or submit a file")
            return self._create(payload=payload)
        if (
            (file is None) == (texts is None)
            or (texts is not None and kind != "embedding")
            or not project_id
            or not project_id.strip()
            or kind not in ("ocr", "embedding")
        ):
            raise TypeError("Provide a file, project_id and kind (ocr or embedding)")
        path = Path(file) if isinstance(file, (str, Path)) else None
        default = "document" if kind == "ocr" else "texts.txt"
        name = (path.name if path else default) if file_name is None else file_name
        key = str(uuid4()) if idempotency_key is None else idempotency_key
        if kind == "ocr":
            body: t.JobInputVariant1 | t.JobInputVariant2
            ocr = t.JobInputVariant1(
                kind="ocr",
                model="felix-ocr-1",
                project_id=project_id,
                file_name=name,
                idempotency_key=key,
            )
            if pages is not None:
                ocr["pages"] = pages
            if index_when_done is not None:
                ocr["index_when_done"] = index_when_done
            body = ocr
        else:
            if pages is not None or index_when_done is not None:
                raise TypeError("OCR options cannot be used for embeddings")
            body = t.JobInputVariant2(
                kind="embedding",
                model="felix-embed-1",
                project_id=project_id,
                file_name=name,
                idempotency_key=key,
            )
        with ExitStack() as stack:
            source: BinaryIO
            if path:
                source = stack.enter_context(path.open("rb"))
            elif texts is not None:
                source = stack.enter_context(_lines(texts))
            elif isinstance(file, bytes):
                source = stack.enter_context(BytesIO(file))
            elif (
                file is not None
                and not isinstance(file, (str, Path))
                and file.seekable()
                and isinstance(file.read(0), bytes)
            ):
                source = file
            else:
                raise TypeError("Supply a path, bytes or a seekable binary stream")
            if not 0 < source.seek(0, 2) <= 200_000_000:
                raise ValueError("Expected a nonempty file up to 200 MB")
            self._warm({"kind": kind, "project_id": project_id})
            try:
                created = self._create(payload=body)
            except (FelixError, HTTPException, OSError, ValueError) as exc:
                if isinstance(exc, FelixError) and exc.status < 500:
                    raise
                raise SubmissionError(key, exc) from exc
            job = created["job"]
            if job["status"] == "awaiting_upload":
                if created["upload"] is None:
                    raise UploadError(job["id"], key)
                try:
                    upload_source(created["upload"], source)
                except (FelixError, HTTPException, OSError, ValueError) as exc:
                    raise UploadError(job["id"], key) from exc
            return job
