# Felix for Python

[API reference](https://felixresearchorg.github.io/felix-sdk/) · Python 3.11+ · Standard library at runtime

## Installation

Install the source preview from the repository root with `python -m pip install ./python`. This preview has not been published to PyPI.

```python
import os
from felix_sdk import Client, upload
from felix_sdk.types import JobInput

client = Client(base_url=os.environ["FELIX_BASE_URL"], token=os.environ["FELIX_TOKEN"])
body: JobInput = {
    "kind": "ocr",
    "model": "felix-ocr-1",
    "project_id": os.environ["FELIX_PROJECT_ID"],
    "file_name": "notes.pdf",
    "idempotency_key": os.environ["FELIX_REQUEST_ID"],
}
created = client.jobs.create(payload=body)
if created["upload"]:
    upload(created["upload"], "notes.pdf")
job = client.jobs.get(params={"job_id": created["job"]["id"]})
print(job["status"])
```

Use an HTTPS origin without `/v1`. Each logical job needs its own request ID. Reuse the same ID and request body after an uncertain create. Store tokens, upload forms and download URLs privately. The optional `client.jobs.hint` operation can warm capacity when a valid file is selected. Submit it independently of the upload. Check `FelixError.status` and `FelixError.problem` for HTTP failures.
