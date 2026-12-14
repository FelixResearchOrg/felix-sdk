# Felix for Python

[API reference](https://felixresearchorg.github.io/felix-sdk/) · Python 3.11+ · Standard library for HTTP and webhooks

## Installation

Install the source preview from the repository root with `python -m pip install ./python`. This preview has not been published to PyPI.

Use an HTTPS origin without `/v1`. Keep your token on the server. Supply a project with contribution access on every call. OCR needs the `ocr` key scope and embeddings need `embed`.

```python
import os
from felix_sdk import Client

client = Client(base_url=os.environ["FELIX_BASE_URL"], token=os.environ["FELIX_TOKEN"])
project_id = os.environ["FELIX_PROJECT_ID"]

document = client.jobs.create(project_id=project_id, kind="ocr", file="notes.pdf")
embeddings = client.jobs.create(project_id=project_id, kind="embedding", texts=["First", "Second"])
current = client.jobs.get(document["id"])
result = client.jobs.result(document["id"])
if result.document is not None and result.markdown is not None:
    print(result.document["failed"], len(result.markdown))
else:
    print(result.job["status"], result.job["status_reason"])

batch = client.jobs.result(embeddings["id"])
if batch.summary is not None and batch.vectors is not None:
    print(batch.summary["missing"], len(batch.vectors))
```

Pass a path, bytes or a seekable binary stream. The SDK reads streams from the beginning and leaves caller-owned streams open. Supply a filename when needed. OCR supports `pages="1-3,5"`. Embeddings accept up to 10,000 nonblank single-line texts or a UTF-8 file with one input per line. The maximum size is 200 MB.

Save the job ID after upload. The creation snapshot can still say `awaiting_upload`. Use `get(id)` to check once and `result(id)` to wait and download. Use `timeout` in seconds (default 300), `on_progress` and a `threading.Event` as `cancel`. Stopping a local wait leaves the job running. A result’s outcome is `complete`, `partial` or `unsuccessful`. Inspect failed pages and missing line ranges. Float32 memory views keep the original positions, including NaN rows. With NumPy installed, use `numpy.asarray(batch.vectors)` for a matrix.

## Observe a job

For a signed-in user install the optional WebSocket transport with `python -m pip install './python[realtime]'` from the source root.

```python
from contextlib import closing

viewer = Client(base_url=os.environ["FELIX_BASE_URL"], token=os.environ["FELIX_USER_TOKEN"],
                realtime_url=os.environ["FELIX_REALTIME_URL"])
with closing(viewer.jobs.watch(document["id"])) as updates:
    for job in updates:
        print(job["status"], job["parts_done"])
```

The watcher resubscribes with fresh tickets and refreshes status after a disconnect. For service keys, use `jobs.result(id)` or webhooks. Call `verify_webhook(raw_body_bytes, headers, secret)` from `felix_sdk` before parsing. Deduplicate the returned `delivery["id"]` and read `delivery["event"]["data"]["job_id"]`. A timestamp outside five minutes or invalid signature raises `WebhookError`.

## Read pages and recover safely

`for job in client.jobs.iterate(project_id=project_id, limit=20):` follows cursors lazily. See the [SDK guide](https://github.com/FelixResearchOrg/felix-sdk#pages-recovery-and-access) for other iterators, scopes and billing. Plain credit strings preserve exact values.

If you may need to retry, supply a unique `idempotency_key` saved before the first call. Reuse it only with identical options and bytes. Otherwise each call generates a new key. A replay skips uploads once processing starts. On uncertain creation recover `SubmissionError.idempotency_key`. On `UploadError`, inspect the existing job using `exc.job_id`. For API errors check `FelixError.status` and `FelixError.problem`.

To handle the upload separately, use `client.jobs.create(payload=body)` with the full request and pass its signed form to `felix_sdk.upload(form, path)`. Keep tokens, forms and download links private.

Use a server that supplies result run numbers. A mismatched or unlabelled download raises `ResultError` instead of returning a previous run’s output. Explicitly retrying processing may cost credits.
