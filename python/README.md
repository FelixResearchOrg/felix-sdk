# Felix for Python

[API reference](https://docs.felixresearch.com/api/) · Python 3.11+ · Standard library for HTTP and webhooks

## Installation

Install the source preview from the repository root with `python -m pip install ./python`. This preview has not been published to PyPI.

Set `FELIX_API_KEY` on your server. The default origin is `https://api.cloud.felixresearch.com`. Override it with `FELIX_BASE_URL` without `/v1`. Explicit options take priority. Pass `project_id` on every call to `client.ocr` and `client.embed`. The client’s project setting, `client.project(id)` and `FELIX_PROJECT_ID` only filter searches, job lists and usage lists. Find the project by name in `client.access()["projects"]` and use its `project_id` in the example below.

```python
from felix_sdk import Felix, progress

client = Felix()
print(client.access()["projects"])  # Choose a project where the key can contribute
project_id = "019afc3e-8c4b-7d2a-9f3e-2b6c1d0e4f5b"  # Replace with your project ID
job_id = client.ocr("notes.pdf", project_id=project_id)
print(progress(client.jobs.get(job_id)))
result = client.jobs.result(job_id)
if result.document is not None:
    print(result.document["pages"], result.document["failed"])
markdown = client.jobs.result(job_id, output="markdown")
batch_id = client.embed(["First", "Second"], project_id=project_id)
batch = client.jobs.result(batch_id)
if batch.summary is not None and batch.vectors is not None:
    print(batch.summary["missing"], len(batch.vectors))
```

Uploads need contribution access and the `ocr` or `embed` scope. Pass a path, bytes or a seekable binary file to OCR. For embeddings pass one text, a sequence of texts or a `pathlib.Path` for a UTF-8 file. Missing rows keep their positions. OCR downloads only the selected format. The SDK reads status with `jobs.get`, then uses [the HTTP result endpoint](https://docs.felixresearch.com/api/jobs/get_result/) for each file. It checks the run before fetching the signed URL without your API key. Embedding results include both the JSON summary and decoded NumPy vectors. Use `client.jobs.list_downloads(job_id)` for recoverable files after cancellation or failure. Use `download(link, run)` to stream a file in chunks.

On Team where enabled, `client.index(job_id)` explicitly submits a separate billable job for completed OCR. Keys need the `index` scope. Search published passages using `client.search("tide tables", limit=5)` with the read-only `search` scope.

## Observe a job

For a signed-in user install the optional WebSocket transport with `python -m pip install './python[realtime]'` from the source root.

```python
import os
from contextlib import closing

viewer = Felix(api_key=os.environ["FELIX_USER_TOKEN"],
                realtime_url=os.environ["FELIX_REALTIME_URL"])
with closing(viewer.jobs.watch(job_id)) as updates:
    for job in updates:
        print(job["status"], job["parts_done"])
```

The watcher resubscribes with fresh tickets and refreshes status after a disconnect. For service keys, use `jobs.result(id)` or webhooks. Call `verify_webhook(raw_body_bytes, headers, secret)` from `felix_sdk` before parsing. Deduplicate the returned `delivery["id"]` and read `delivery["event"]["data"]["job_id"]`. A timestamp outside five minutes or invalid signature raises `WebhookError`.

## Company proxies and certificates

Every connection uses the proxy settings that Python's own `urllib` uses: `HTTPS_PROXY` and `NO_PROXY` first, then the system settings on macOS and Windows. This covers API calls, uploads, downloads and `jobs.watch`.

```sh
export HTTPS_PROXY="http://user:password@proxy.example.com:8080"
export NO_PROXY="localhost,.example.com"
```

Leave out `user:password@` if your proxy needs no login, and percent-encode special characters in either part. The proxy opens a tunnel. It sees the host name but never your API key or files, and TLS is still checked against Felix or storage. Only `http://` proxy addresses are supported. Any other kind raises a `ValueError`. Automatic configuration (PAC) files are not read.

If your network inspects TLS with its own certificate, set `SSL_CERT_FILE` to a PEM file. It replaces Python's default certificate file, so include the public root certificates as well as your company's. On Windows, Python also trusts the Windows certificate store.

## Read pages and recover safely

`for job in client.jobs.iterate(limit=20):` follows cursors lazily. See the [SDK guide](https://github.com/FelixResearchOrg/felix-sdk#pages-recovery-and-access) for other iterators, scopes and billing. Plain credit strings preserve exact values.

If you may need to retry, supply a unique `idempotency_key` saved before the first call. Reuse it only with identical options and bytes. Otherwise each call generates a new key. A replay skips uploads once processing starts. On uncertain creation recover `SubmissionError.idempotency_key`. On `UploadError`, inspect the existing job using `exc.job_id`. For API errors check `FelixError.status` and `FelixError.problem`.

To handle the upload separately, use `client.raw.jobs.create(payload=body)` with the full request and pass its signed form to `felix_sdk.upload(form, path)`. Keep tokens, forms and download links private.

Use a server that supplies result run numbers. A mismatched or unlabelled download raises `ResultError` instead of returning a previous run’s output. Explicitly retrying processing may cost credits.
