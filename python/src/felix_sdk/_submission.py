"""Single-call submission for file jobs. Processing continues after upload."""

from __future__ import annotations

from http.client import HTTPException
from pathlib import Path
from threading import BoundedSemaphore, Thread
from typing import Literal, Protocol, overload
from uuid import uuid4

from . import types as t
from ._http import FelixError, upload_source

_hint_slots = BoundedSemaphore(2)


class UploadError(Exception):
    """The job exists, but its upload could not be confirmed."""

    def __init__(self, job_id: str) -> None:
        super().__init__("File upload unconfirmed. Check the job before resubmitting.")
        self.job_id = job_id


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
        file: str | Path,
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
        file: str | Path,
        project_id: str,
        kind: Literal["embedding"],
        idempotency_key: str | None = None,
        file_name: str | None = None,
    ) -> t.Job: ...

    def create(
        self,
        *,
        payload: t.JobInput | None = None,
        file: str | Path | None = None,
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
            file is None
            or not project_id
            or not project_id.strip()
            or kind not in ("ocr", "embedding")
        ):
            raise TypeError("Provide a file, project_id and kind (ocr or embedding)")
        path = Path(file)
        name = path.name if file_name is None else file_name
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
        with path.open("rb") as source:
            if not 0 < source.seek(0, 2) <= 200_000_000:
                raise ValueError("Expected a nonempty file up to 200 MB")
            self._warm({"kind": kind, "project_id": project_id})
            created = self._create(payload=body)
            job = created["job"]
            if job["status"] == "awaiting_upload":
                if created["upload"] is None:
                    raise UploadError(job["id"])
                try:
                    upload_source(created["upload"], source)
                except (FelixError, HTTPException, OSError, ValueError) as exc:
                    raise UploadError(job["id"]) from exc
            return job
