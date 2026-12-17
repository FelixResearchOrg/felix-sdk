"""Project-scoped operations for applications."""

from __future__ import annotations
from collections.abc import Sequence
from os import environ
from pathlib import Path
from typing import BinaryIO, cast
from uuid import uuid4
from .client import Client, Operations
from . import types as t


class Felix(Operations):
    """A client with an optional default project. No mutable global client state."""

    def __init__(
        self,
        api_key: str | None = None,
        *,
        project_id: str | None = None,
        base_url: str | None = None,
        realtime_url: str | None = None,
        timeout: float = 30,
    ) -> None:
        """Read environment defaults once and let explicit options take precedence."""
        self._project_id = (
            environ.get("FELIX_PROJECT_ID") if project_id is None else project_id
        )
        self.raw = Client(
            base_url=environ.get(
                "FELIX_BASE_URL", "https://api.cloud.felixresearch.com"
            )
            if base_url is None
            else base_url,
            token=environ.get("FELIX_API_KEY", "") if api_key is None else api_key,
            realtime_url=environ.get("FELIX_REALTIME_URL")
            if realtime_url is None
            else realtime_url,
            timeout=timeout,
        )
        super().__init__(self.raw, self._project_id)

    def project(self, project_id: str) -> Felix:
        """Share the transport while binding a new default for subsequent calls."""
        scoped = Felix.__new__(Felix)
        scoped.raw, scoped._project_id = self.raw, project_id
        Operations.__init__(scoped, self.raw, project_id)
        return scoped

    def _destination(self, project_id: str | None) -> str:
        """Require an explicit destination for every upload."""
        value = self._project_id if project_id is None else project_id
        if not value or not value.strip():
            raise ValueError("Set FELIX_PROJECT_ID or pass project_id")
        return value

    def access(self) -> t.ApiKeysAccessResponse:
        """Read only this API key's effective scopes and granted projects."""
        return self.raw.api_keys.access()

    def ocr(
        self,
        file: str | Path | bytes | BinaryIO,
        *,
        project_id: str | None = None,
        file_name: str | None = None,
        pages: str | None = None,
        idempotency_key: str | None = None,
    ) -> str:
        """Submit an OCR upload and return its ID without waiting for processing."""
        return self.raw.jobs.create(
            kind="ocr",
            file=file,
            project_id=self._destination(project_id),
            file_name=file_name,
            pages=pages,
            idempotency_key=idempotency_key,
        )["id"]

    def embed(
        self,
        text: str | Sequence[str] | Path | bytes | BinaryIO,
        *,
        project_id: str | None = None,
        file_name: str | None = None,
        idempotency_key: str | None = None,
    ) -> str:
        """A string is one input. Use Path for a file or a sequence for multiple rows."""
        project = self._destination(project_id)
        if isinstance(text, (Path, bytes)) or hasattr(text, "read"):
            return self.raw.jobs.create(
                kind="embedding",
                project_id=project,
                file=cast(Path | bytes | BinaryIO, text),
                file_name=file_name,
                idempotency_key=idempotency_key,
            )["id"]
        return self.raw.jobs.create(
            kind="embedding",
            project_id=project,
            texts=[text] if isinstance(text, str) else text,
            file_name=file_name,
            idempotency_key=idempotency_key,
        )["id"]

    def index(self, job_id: str, *, idempotency_key: str | None = None) -> str:
        """Start a separate, billable indexing job for a finished OCR job."""
        key = str(uuid4()) if idempotency_key is None else idempotency_key
        return self.raw.jobs.index(
            params={"job_id": job_id}, payload={"idempotency_key": key}
        )["id"]

    def search(
        self,
        query: str,
        *,
        project_id: str | None = None,
        except_project_id: str | None = None,
        limit: int | None = None,
    ) -> t.SearchResults:
        """Search published documents inside an optional project filter."""
        data: t.SearchInput = {"query": query}
        if except_project_id is not None:
            if project_id is not None:
                raise ValueError("Choose one project filter")
            data["except_project_id"] = except_project_id
        else:
            project = self._project_id if project_id is None else project_id
            if project is not None:
                data["project_id"] = project
        if limit is not None:
            data["limit"] = limit
        return self.raw.search.search(payload=data)
