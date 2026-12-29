# Felix SDK

[API reference and examples](https://docs.felixresearch.com/api/) · [OpenAPI 3.1](docs/openapi.json) · [Python](python/README.md)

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

Set `FELIX_API_KEY` on your server. The default origin is `https://api.cloud.felixresearch.com`. Use `FELIX_BASE_URL` for another environment, without `/v1`. Explicit `apiKey`, `projectId`, `baseUrl` and `realtimeUrl` options take precedence over the environment. Keep keys out of client bundles, logs and source control.

```ts
import { Felix, progress } from "felix-sdk"

const client = new Felix()
const { projects } = await client.access()
console.log(projects) // Choose a project where the key can contribute
```

Pass `projectId` on every call to `client.ocr` and `client.embed`. The client’s project setting, `client.project(id)` and `FELIX_PROJECT_ID` only filter searches, job lists and usage lists. Call `client.access()` with your API key, find the project by name and copy its `project_id` into the examples below. The key needs a `contribute` or `manage` role and the `ocr` or `embed` scope for the job.

## Submit, check or wait

```ts
const projectId = "019afc3e-8c4b-7d2a-9f3e-2b6c1d0e4f5b" // Replace with your project ID
const jobId = await client.ocr("notes.pdf", { projectId, pages: "1-3,7" })
const job = await client.jobs.get(jobId)
console.log(progress(job))

const result = await client.jobs.result(jobId)
if (result.outcome !== "unsuccessful" && result.kind === "ocr" && result.output === "json") {
  console.log(result.document.pages, result.document.failed)
}
const markdown = await client.jobs.result(jobId, { output: "markdown" })
const batchId = await client.embed(["First", "Second", "First"], { projectId })
const batch = await client.jobs.result(batchId)
if (batch.outcome !== "unsuccessful" && batch.kind === "embedding") {
  console.log(batch.summary.missing, batch.vectors.length)
}
```

Submission returns the job ID after signed upload. Use a path in Node.js 22.3+ or a File or Blob. Node opens a file-backed Blob, so keep the original file unchanged until upload finishes. `client.embed("one text", { projectId })` treats a string as one row. A batch accepts up to 10,000 nonblank strings without line breaks, or a UTF-8 Blob with one input per line. Missing vectors retain their positions as NaNs.

`jobs.result` waits up to five minutes by default. Set `timeoutMs`, `signal` or `onProgress` as needed. A stopped wait leaves processing alone. OCR downloads one format at a time. To stream an individual file, use `download(link, job.run)` with a result from `client.jobs.listDownloads(jobId)`. The shared source file has a null run. A mismatched run raises an error.

### HTTP results

Use [GET /v1/jobs/{job_id}/result](https://docs.felixresearch.com/api/jobs/get_result/) for a single file. Active runs return the job with HTTP 202. Wait the number of seconds in `Retry-After` before polling again. Complete and partially complete runs redirect with HTTP 303. Only send your API key to Felix. Treat the signed location as private.

```sh
curl --location --proto-redir =https "$FELIX_BASE_URL/v1/jobs/$JOB_ID/result" \
  -H "Authorization: Bearer $FELIX_API_KEY"
```

The default is the OCR document or embedding summary as JSON. Append `?output=markdown` for OCR text or `?output=vectors` for the NumPy matrix. The SDK checks the producing run and retrieves both embedding files. Indexing has no result file. A failed or cancelled job returns HTTP 409. Use `jobs.listDownloads` to recover any successful parts.

### Company proxies and certificates

Node's built-in `fetch` ignores proxy settings unless you turn them on. This needs Node 22.21 or later, or Node 24 or later. Set these before Node starts:

```sh
export NODE_USE_ENV_PROXY=1
export HTTPS_PROXY="http://proxy.example.com:8080"
export NODE_EXTRA_CA_CERTS="/path/to/company-ca.pem" # Only if your network inspects TLS
```

`NO_PROXY` lists hosts to reach directly. `NODE_EXTRA_CA_CERTS` adds your company's certificate to the ones Node already trusts. See Node's guide to [enterprise networks](https://nodejs.org/en/learn/http/enterprise-network-configuration). For Python, see [its own settings](python/README.md#company-proxies-and-certificates).

## Effect

```ts
import { Effect } from "effect"
import { createFelix } from "felix-sdk/effect"

const program = Effect.gen(function* () {
  const client = yield* createFelix()
  const projectId = "019afc3e-8c4b-7d2a-9f3e-2b6c1d0e4f5b" // Replace with your project ID
  const id = yield* client.ocr("notes.pdf", { projectId })
  return yield* client.jobs.result(id)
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

Use `for await (const job of client.jobs.iterate({ limit: 20 }))` to read items lazily. Other iterators include `projects.iterate`, `members.iterate`, `apiKeys.iterate`, `audit.iterate`, `credits.iterateEntries` and `credits.iterateUsage`. Effect exposes streams with the same names. List and iterator methods accept numeric limits up to 100.

| Situation | Action |
| --- | --- |
| Creation response lost | Save a unique `idempotencyKey` before submission. If a response is uncertain, recover the key from `SubmissionError.idempotency_key` and replay identical inputs only. |
| Upload interrupted | Inspect `UploadError.job_id` with `get`. Replaying a submission that already advanced skips storage. |
| Result retrieval failed | Check the job ID and run. Retry the read, or request fresh signed links. |
| Processing failed | Review missing rows or pages. Explicit `jobs.retry` may reserve credits for a new run. The SDK never requests it automatically. |
| Access denied | Check the scope, project grant and key creator's permissions. For a plain HTTP error, inspect `FelixError.problem` for the code and request ID. Never log credentials, signed URLs or file content. |

The low-level `client.raw.jobs.create({ payload })` still returns a job and signed upload form. Use `upload(form, file)` to handle it separately.

### Administration, search and billing

Use the [reference](https://docs.felixresearch.com/api/) to filter operations by identity. Signed-in administrators manage projects, memberships, roles, key grants, organisation settings and audit history. Management scopes are separate from job scopes. Some sensitive actions require a recent sign-in.

OCR and embedding never index automatically. Where enabled on Team, `await client.index(jobId)` creates a separate billable job for completed OCR. It needs contribution access, permission to run jobs and the `index` scope for keys. Use `await client.search("tide tables", { limit: 5 })` to query published documents with the separate read-only `search` scope. Supply at most one of `projectId` and `exceptProjectId`.

With a signed-in person's usage permission, filter `credits.iterateUsage({ jobId })` and match the run. Keep exact credit amounts in the plain clients as decimal strings. A billing checkout link starts a purchase. Verify payment before updating a balance.

## Development

The public Effect definitions are under `src/effect/schemas`. Run `npm run generate` after a contract change. It derives the OpenAPI document and both plain clients. Run `npm test` and `PYTHONPATH=python/src python3 -m unittest discover -s tests` before packaging. Never include credentials in an example or issue.
