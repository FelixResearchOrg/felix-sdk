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

## Your first project

Set `FELIX_BASE_URL` to your environment’s HTTPS origin without `/v1`. Use the dashboard’s API key setup to copy the project settings. Store the actual token separately on the server. A job key needs the `ocr` or `embed` scope and contribution access to the selected project. An API key cannot enumerate projects with `projects.list` or identify a person with `me.get`.

A read-only connectivity check is `client.jobs.list({ query: { project_id, limit: "1" } })`. An empty list is valid. This check does not establish whether the key can submit paid work.

## Submit, check or wait

Each example submission creates a job. For OCR, pass a File or Blob. Use a file name for an unnamed Blob. For embeddings, pass an array of texts or a UTF-8 file with one input per line.

```ts
import { openAsBlob } from "node:fs"
import { createClient } from "felix-sdk"

const client = createClient({
  baseUrl: process.env.FELIX_BASE_URL!,
  token: process.env.FELIX_TOKEN!,
})
const project_id = process.env.FELIX_PROJECT_ID!
const job = await client.jobs.create({
  project_id, kind: "ocr", file: await openAsBlob("notes.pdf"), file_name: "notes.pdf",
})
const current = await client.jobs.get(job.id) // one read
const result = await client.jobs.result(job.id) // waits, then downloads
if (result.outcome === "unsuccessful") {
  console.log(result.job.status, result.job.status_reason)
} else if (result.kind === "ocr") {
  console.log(result.document.pages.length, result.document.failed, result.markdown.length)
}

const batch = await client.jobs.create({
  project_id, kind: "embedding", texts: ["First text", "Second text"],
})
const embedded = await client.jobs.result(batch.id)
if (embedded.outcome !== "unsuccessful" && embedded.kind === "embedding") {
  console.log(embedded.summary.missing, embedded.vectors.length)
}
```

- `create` sends a best-effort capacity hint and returns the job after storage accepts the upload. Save its ID. The creation snapshot may still say `awaiting_upload`. Use `get` to check once or resume with `result` in another process.
- `result` polls independently of WebSockets. The default deadline is five minutes. Pass `{ timeoutMs, signal, onProgress }` to control the wait. Stopping it leaves processing alone. Only `jobs.cancel` requests remote cancellation.
- Check `outcome` for `complete`, `partial` or `unsuccessful`. The final job is always included. OCR returns structured JSON and Markdown. Selected pages that failed appear in `document.failed`. Embeddings return a summary and Float32Array row views. Missing lines remain NaN rows and appear in `summary.missing`. Line 1 corresponds to row 0.
- OCR accepts `pages: "1-3,5"`. Inputs must be nonempty and at most 200 MB. Each embedding array has 1–10,000 nonblank single-line strings. The SDK preserves duplicates and order. It never splits a request into extra jobs.
- The full result helper reads the files into memory. To stream just one file, request `jobs.list_downloads({ params: { job_id: job.id } })` and use the selected HTTPS URL without credentials. Results must match the finished run. While a retry runs, links can still point to the preceding run. The shared source has a null run. The helper refuses unlabelled or mismatched files, so use a server that returns the download run.

## Effect

```ts
import { Effect } from "effect"
import { createClient } from "felix-sdk/effect"

const program = Effect.gen(function* () {
  const client = yield* createClient({
    baseUrl: process.env.FELIX_BASE_URL!,
    token: process.env.FELIX_TOKEN!,
  })
  const job = yield* client.jobs.create({
    project_id: process.env.FELIX_PROJECT_ID!, kind: "embedding", texts: ["First text"],
  })
  return yield* client.jobs.result(job.id)
})
const result = await Effect.runPromise(program)
```

The convenience constructor includes the fetch layer. Use `makeClient` for a custom Effect HTTP layer. Interrupting the wait releases local resources. Signed storage transfers use platform fetch separately from API middleware.

## Realtime and callbacks

For **signed-in users**, supply the environment’s secure `realtimeUrl` alongside `baseUrl` and the person's bearer token. Pass only the WebSocket address, without a ticket or query string.

```ts
for await (const job of client.jobs.watch(jobId)) {
  console.log(job.status, job.parts_done, job.part_count)
}
```

The iterator subscribes with a single-use ticket, refreshes after each connection, reports progress and reads the final job. Breaking the loop closes the socket. Pass `{ signal }` for cancellation. Effect returns a Stream, consumed with `Stream.runForEach`. After repeated disconnects without progress, resume by ID. A subscription refusal ends the watch. Use `result` separately to fetch files.

For **API keys**, poll with `result` or configure signed webhooks. To verify a delivery pass the raw request body before any JSON middleware.

```ts
import { verifyWebhook } from "felix-sdk"

const { id, event } = await verifyWebhook(
  new Uint8Array(await request.arrayBuffer()), request.headers, signingSecret,
)
```

The Effect export returns an Effect. Verification rejects an invalid signature or timestamp more than five minutes from local time. Store the ID once in your database and acknowledge only after durable acceptance. Repeat deliveries are possible. Fetch current state using `event.data.job_id`.

## Pages, recovery and access

Use `for await (const job of client.jobs.iterate({ project_id, limit: 20 }))` to read items lazily. The other iterators are `projects.iterate`, `members.iterate`, `api_keys.iterate`, `audit.iterate`, `credits.iterate_entries` and `credits.iterate_usage`. Effect exposes streams with the same names. Use numeric page sizes up to 100. Original plain list calls use strings for query parameters.

| Situation | Action |
| --- | --- |
| Creation response lost | Save a unique `idempotency_key` before submission. If a response is uncertain, recover the key from `SubmissionError.idempotency_key` and replay identical inputs only. |
| Upload interrupted | Inspect `UploadError.job_id` with `get`. Replaying a submission that already advanced skips storage. |
| Result retrieval failed | Check the job ID and run. Retry the read, or request fresh signed links. |
| Processing failed | Review missing rows or pages. Explicit `jobs.retry` may reserve credits for a new run. The SDK never requests it automatically. |
| Access denied | Check the scope, project grant and key creator's permissions. For a plain HTTP error, inspect `FelixError.problem` for the code and request ID. Never log credentials, signed URLs or file content. |

The low-level `jobs.create({ payload })` still returns a job and signed upload form. Use `upload(form, file)` to handle it separately.

### Administration, search and billing

Use the [reference](https://felixresearchorg.github.io/felix-sdk/) to filter operations by identity. Signed-in administrators manage projects, memberships, roles, key grants, organisation settings and audit history. Management scopes are separate from job scopes. Some sensitive actions require a recent sign-in.

Team keyword search needs a published index and an enabled search service. A key needs `search`. Quote exact phrases and supply at most one of `project_id` and `except_project_id`. Direct indexing is unavailable in the current service. A completed OCR job alone does not establish searchability.

With a signed-in person's usage permission, filter `credits.iterate_usage({ job_id })` and match the run. Keep exact credit amounts in the plain clients as decimal strings. A billing checkout link starts a purchase. Verify payment before updating a balance.

## Development

The public Effect definitions are under `src/effect/schemas`. Run `npm run generate` after a contract change. It derives the OpenAPI document and both plain clients. Run `npm test` and `PYTHONPATH=python/src python3 -m unittest discover -s tests` before packaging. Never include credentials in an example or issue.
