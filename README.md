# Felix SDK

[API reference and examples](https://felixresearchorg.github.io/felix-sdk/) · [OpenAPI 3.1](docs/openapi.json) · [Python](python/README.md)

Create OCR and embedding jobs, upload files, follow results and manage projects. The Promise client has no runtime dependencies. The optional Effect client uses the public schemas directly. The Python client uses the standard library.

## Installation

**Source preview.** No package has been published to npm or PyPI. Use Node 22 or later. From a checkout of this repository, run:

```sh
npm ci
npm test
npm pack
```

In your application, install the resulting archive with `npm install /path/to/felix-sdk-0.1.0-rc.1.tgz`. For `felix-sdk/effect`, also install `effect@4.1.6`. See [Python installation](python/README.md) for Python 3.11 or newer.

## Send a document

Use your environment’s HTTPS origin without a trailing version path. Keep your token on the server. An API key needs the appropriate job scope and permission to contribute to the project. The following Node example expects a small local PDF.

```ts
import { openAsBlob } from "node:fs"
import { createClient, upload } from "felix-sdk"

const client = createClient({
  baseUrl: process.env.FELIX_BASE_URL!,
  token: process.env.FELIX_TOKEN!,
})
const project_id = process.env.FELIX_PROJECT_ID!
const file = await openAsBlob("notes.pdf", { type: "application/pdf" })

// Optional and free. Never wait for a hint before starting an upload.
void client.jobs.hint({ payload: { project_id, kind: "ocr" } }).catch(() => {})

const result = await client.jobs.create({
  payload: {
    project_id,
    kind: "ocr",
    model: "felix-ocr-1",
    file_name: "notes.pdf",
    idempotency_key: process.env.FELIX_REQUEST_ID!,
  },
})
if (result.upload) await upload(result.upload, file)
const job = await client.jobs.get({ params: { job_id: result.job.id } })
console.log(job.status)
```

Choose a unique request ID once per logical submission. Reuse it only with identical inputs if the response is lost. Uploading starts asynchronous work. When the job ends, call `jobs.list_downloads` with the same parameters. Download links and upload forms are sensitive and expire.

The plain clients use the JSON wire format, including exact decimal strings for credits and strings for query parameters. They do not retry mutations. A failed HTTP response raises `FelixError` with a status and an optional API problem. Check the problem code and request ID before deciding how to recover. A person’s sign-in is required for certain routes. The reference lists the access rules for each operation.

## Development

The public Effect definitions are under `src/effect/schemas`. Run `npm run generate` after a contract change. It derives the OpenAPI document and both plain clients. Run `npm test` and `PYTHONPATH=python/src python3 -m unittest discover -s tests` before packaging. Never include credentials in an example or issue.
