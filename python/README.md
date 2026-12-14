# Felix for Python

[API reference](https://felixresearchorg.github.io/felix-sdk/) · Python 3.11+ · Standard library at runtime

## Installation

Install the source preview from the repository root with `python -m pip install ./python`. This preview has not been published to PyPI.

Use an HTTPS origin without `/v1`. Keep your token on the server. Supply a project with contribution access on every call. OCR needs the `ocr` key scope and embeddings need `embed`.

```python
import os
from felix_sdk import Client

client = Client(base_url=os.environ["FELIX_BASE_URL"], token=os.environ["FELIX_TOKEN"])
project_id = os.environ["FELIX_PROJECT_ID"]

document = client.jobs.create(project_id=project_id, kind="ocr", file="notes.pdf")
embeddings = client.jobs.create(project_id=project_id, kind="embedding", file="texts.txt")
print(document["id"], embeddings["id"])
```

Each call sends a best-effort capacity hint and streams one file from a path or `pathlib.Path`. The filename defaults to the path’s last component. Pass `pages="1-3,5"` to select OCR pages. Use UTF-8 text with one input per line for embeddings. The maximum file size is 200 MB.

The returned job is the creation snapshot. Even after a successful upload it can say `awaiting_upload`. Save the ID and use `client.jobs.get(params={"job_id": document["id"]})` for current status. Once the job ends, check for partial errors and use `jobs.list_downloads` with the same parameters.

If you may need to retry, supply a unique `idempotency_key` saved before the first call. Reuse it only with identical options and bytes. Otherwise each call generates a new key. A replay skips uploads once processing starts. On `UploadError`, inspect the existing job using `exc.job_id`. For API errors check `FelixError.status` and `FelixError.problem`.

To handle the upload separately, use `client.jobs.create(payload=body)` with the full request and pass its signed form to `felix_sdk.upload(form, path)`. Keep tokens, forms and download links private.
