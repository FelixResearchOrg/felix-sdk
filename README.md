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

## Submit a file

Use your environment’s HTTPS origin without `/v1`. Keep the token on the server. Choose a project where your key can contribute and use the `ocr` or `embed` scope for the corresponding example. Each call submits a separate job.

```ts
import { openAsBlob } from "node:fs"
import { createClient } from "felix-sdk"

const client = createClient({
  baseUrl: process.env.FELIX_BASE_URL!,
  token: process.env.FELIX_TOKEN!,
})
const project_id = process.env.FELIX_PROJECT_ID!

const document = await client.jobs.create({
  project_id,
  kind: "ocr",
  file: await openAsBlob("notes.pdf"),
  file_name: "notes.pdf",
})

const embeddings = await client.jobs.create({
  project_id,
  kind: "embedding",
  file: new Blob(["First text\nSecond text"]),
})

console.log(document.id, embeddings.id)
```

Pass a `File` to use its name automatically. A plain `Blob` defaults to `document` for OCR or `texts.txt` for embeddings. OCR accepts an optional page selection such as `pages: "1-3,5"`. Embeddings take UTF-8 text with one input per line. Files must be nonempty and at most 200 MB.

The [Effect client](https://felixresearchorg.github.io/felix-sdk/#start) takes the same file options. Inside `Effect.gen`, use `yield* client.jobs.create({ project_id, kind: "ocr", file })`. The API uses your configured HTTP client. The signed storage upload uses the platform’s fetch directly, without Felix credentials.

## Track or recover a submission

The file form sends a best-effort capacity hint, creates the job and uploads the file. It returns the job once storage accepts the file. Processing continues asynchronously. The creation response can still say `awaiting_upload`. Save the ID and check the current status with `client.jobs.get({ params: { job_id: document.id } })`. When the job ends, use `jobs.list_downloads` with the same parameters for fresh links. Check for `completed_with_errors` before treating results as complete.

For automatic retries in your application, generate and save a unique `idempotency_key` **before** the first call. Pass it again only for the identical project, options and file. If omitted, each new call generates a new key. A replay skips upload when the job has advanced. If upload fails, `UploadError.job_id` identifies the existing job. Check it before trying again.

To manage the transfer yourself, keep using `jobs.create({ payload })` with the full request body. This returns `{ job, upload }`. The standalone `upload(form, file)` helper remains available from `felix-sdk`. Keep signed forms and download links private.

The plain clients use the JSON wire format, including exact decimal strings for credits and strings for query parameters. They do not retry mutations. A failed HTTP response raises `FelixError` with a status and an optional API problem. Check the problem code and request ID before deciding how to recover. A person’s sign-in is required for certain routes. The reference lists the access rules for each operation.

## Development

The public Effect definitions are under `src/effect/schemas`. Run `npm run generate` after a contract change. It derives the OpenAPI document and both plain clients. Run `npm test` and `PYTHONPATH=python/src python3 -m unittest discover -s tests` before packaging. Never include credentials in an example or issue.
