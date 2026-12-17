import { Schema } from "effect";
import { progress } from "felix-sdk";
import {
  Api,
  Document,
  NewJob,
  WebhookEvent,
  parsePages,
  isManagementScope,
  ListPage,
  Job,
  maxPagesPerJob,
} from "felix-sdk/effect";
import { paged } from "../dist/generated.js";
import { display, pythonResults } from "../scripts/reference-results.mjs";
import { camel, id, inputs } from "./examples.mjs";
import { outputs } from "./outputs.mjs";

/** One synthetic document shared by the result and file examples. */
export const document = Schema.decodeUnknownSync(Document)({
  pages: [
    {
      page: 1,
      blocks: [
        {
          kind: "paragraph",
          page: 1,
          position: 0,
          box: { left: 0.1, top: 0.2, right: 0.8, bottom: 0.25 },
          text: "High tide at noon.",
        },
      ],
    },
  ],
  failed: [],
});
const markdown = document.pages[0].blocks[0].text;
const vector = [0.125, -0.25, 0.0625];
const delivery = {
  id: "msg_example",
  event: {
    type: "job.ended",
    timestamp: outputs["jobs.get"].ended_at,
    data: { job_id: id, outcome: "completed" },
  },
};

/** Pair native outputs with snippets. Effect fragments run inside Effect.gen. */
function example(
  label,
  typescript,
  python,
  value,
  effect = typescript
    .replaceAll("await ", "yield* ")
    .replaceAll('"felix-sdk"', '"felix-sdk/effect"'),
  decoded = value,
) {
  const code = { typescript, python, effect };
  const output = {
    typescript: display(value),
    python: value,
    effect: display(decoded),
  };
  for (const lang of Object.keys(code))
    if (!code[lang]) {
      delete code[lang];
      delete output[lang];
    }
  return { label, code, output };
}

/** Display the selected field of a completed job, preserving partial output. */
function resultExample(label, kind, field, value) {
  const md = field === "markdown";
  const batch = kind === "embedding";
  return example(
    label,
    `const result = await client.jobs.result(jobId${md ? ', { output: "markdown" }' : ""})
if (result.outcome !== "unsuccessful" &&
    result.kind === "${kind}"${batch ? "" : ' && result.output === "' + (md ? "markdown" : "json") + '"'}) {
  console.log(${batch ? "Array.from(result.vectors[0].slice(0, 3))" : "result." + field})
}`,
    `result = client.jobs.result(job_id${md ? ', output="markdown"' : ""})
if result.${field} is not None:
    print(${batch ? "list(result.vectors[0][:3])" : "result." + field})`,
    value,
  );
}

/** Generate one iterator reference per cursor-enabled SDK operation. */
function iterator([group, method, each]) {
  const endpoint = group + "." + method;
  const key = group + "." + each;
  const name = camel(key);
  const page = outputs[endpoint];
  const [schema] = Api.groups[group].endpoints[method].success;
  const decoded = Schema.decodeUnknownSync(schema)(page);
  const filters = {
    projects:
      "Use beingDeleted (being_deleted in Python) to include projects pending deletion.",
    api_keys:
      "Use createdBy (created_by in Python) to select a creator, or active to request active keys.",
    jobs: "Use projectId (project_id in Python) to restrict the jobs to a project.",
    credits:
      "For usage, filter by projectId or jobId (project_id or job_id in Python).",
  };
  return {
    id: key,
    names: ["client." + name, "client." + key],
    description:
      "Read " +
      ({
        api_keys: "API keys",
        audit: "audit events",
        credits: method === "list_usage" ? "usage records" : "credit entries",
      }[group] ?? group) +
      " one item at a time across pages.",
    parameters: [
      "limit sets the page size, from 1 to 100. The default is 50. Pass cursor to resume from a previous page.",
      ...(filters[group] && method !== "list_entries" ? [filters[group]] : []),
    ],
    returns:
      "A TypeScript async iterator, Python iterator or Effect Stream. The example shows a single item. Stop iterating to avoid fetching further pages.",
    links: [endpoint],
    examples: [
      example(
        "One item",
        `for await (const item of client.${name}({ limit: 20 })) {
  console.log(item)
}`,
        `for item in client.${key}(limit=20):
    print(item)`,
        page.items[0],
        `import { Effect, Stream } from "effect"

yield* Stream.runForEach(
  client.${name}({ limit: 20 }),
  item => Effect.log(item)
)`,
        decoded.items[0],
      ),
    ],
  };
}

/** Describe the SDK conveniences which cannot be discovered from the OpenAPI paths. */
export function sdkMethods() {
  const methods = [
    {
      id: "jobs.result",
      names: ["client.jobs.result"],
      description:
        "Wait for a job and read its OCR document, Markdown or embedding vectors.",
      parameters: [
        "Pass the job ID returned by client.ocr, client.embed or client.index. Use jobs.get for a single status check.",
        "For OCR, output defaults to json. Select markdown to download the separate Markdown file. Only the requested file is downloaded.",
        "The default wait is five minutes. Set timeoutMs in TypeScript or Effect, or timeout in seconds in Python. Use onProgress or on_progress to receive updates.",
        "Stop waiting with an AbortSignal in TypeScript, interruption in Effect or a cancel event in Python. Stopping the wait leaves the job running.",
      ],
      returns:
        "The result includes the final job, kind and outcome. Check for complete, partial or unsuccessful. A partial result still contains the available data. An unsuccessful job has no files. Indexing returns the job and outcome only.",
      notes: [
        "OCR JSON contains pages with ordered blocks, extracted text and page-relative boxes. The failed list gives a page number and reason for each failure. Markdown is a string.",
        "For embeddings, summary describes the model, dimensions, line count and missing rows. Each input retains its position in vectors. Missing rows contain NaNs. The example prints three values from the first vector.",
        "The SDK checks the download run against the finished job. If waiting or decoding fails, check the job by ID before submitting again.",
      ],
      links: [
        "jobs.get",
        "jobs.list_downloads",
        "jobs.watch",
        "ocr",
        "embed",
        "jobs.create",
        "jobs.index",
      ],
      examples: [
        resultExample("OCR JSON", "ocr", "document", document),
        resultExample("Markdown", "ocr", "markdown", markdown),
        resultExample("Embeddings", "embedding", "vectors", vector),
      ],
    },
    {
      id: "ocr",
      names: ["client.ocr"],
      description: "Upload a document for OCR and return its job ID.",
      parameters: [
        "Pass a file and a project ID on every call. Use a path in Node.js 22.3+, a browser File or Blob, or a Python path, bytes or seekable binary file. Keep the file unchanged until upload completes.",
        "Use pages to select a range such as 1-3,7. Set fileName or file_name to name the file. For safe retries, reuse idempotencyKey or idempotency_key with identical input.",
        "The key needs the ocr scope and contribution access to the project.",
      ],
      returns:
        "A job ID string after upload. Use jobs.result to read the document. Indexing is a separate billable operation.",
      links: ["jobs.result", "jobs.create", "api_keys.access", "jobs.index"],
      examples: [
        example(
          "Job ID",
          'await client.ocr("notes.pdf", { projectId })',
          'client.ocr("notes.pdf", project_id=project_id)',
          id,
        ),
      ],
    },
    {
      id: "embed",
      names: ["client.embed"],
      description: "Submit one text, a batch or a UTF-8 file for embedding.",
      parameters: [
        "Pass projectId or project_id on every submission. The key needs the embed scope and contribution access to this project.",
        "A string is always one text. Pass up to 10,000 nonblank strings without line breaks, or use a Blob or Python Path with one text per line.",
        "Set fileName or file_name to name the input. Reuse idempotencyKey or idempotency_key only for retries with identical input.",
      ],
      returns:
        "A job ID string after upload. Use jobs.result to retrieve the summary and vectors in input order, including duplicates.",
      links: ["jobs.result", "jobs.create", "api_keys.access"],
      examples: [
        example(
          "Job ID",
          'await client.embed(["Tides", "Currents"], { projectId })',
          'client.embed(["Tides", "Currents"], project_id=project_id)',
          id,
        ),
      ],
    },
    {
      id: "project",
      names: ["client.project"],
      description: "Create a client that filters reads by project.",
      parameters: [
        "Pass a granted project ID. The filter applies to searches, job lists and usage lists, including iterators. A per-call filter takes precedence.",
      ],
      returns:
        "A separate client. The original client is unchanged. Both clients require an explicit project ID on every OCR and embedding submission.",
      links: [
        "api_keys.access",
        "jobs.list",
        "credits.list_usage",
        "search.search",
      ],
      examples: [
        example(
          "Filtered jobs",
          "const scoped = client.project(projectId)\nawait scoped.jobs.list({ limit: 1 })",
          "scoped = client.project(project_id)\nscoped.jobs.list(limit=1)",
          outputs["jobs.list"],
          undefined,
          Schema.decodeUnknownSync(
            [...Api.groups.jobs.endpoints.list.success][0],
          )(outputs["jobs.list"]),
        ),
      ],
    },
    {
      id: "jobs.watch",
      names: ["client.jobs.watch"],
      description:
        "Follow job status changes over a WebSocket until the job ends.",
      parameters: [
        "Pass a job ID. Configure realtimeUrl or realtime_url with the secure WebSocket address and use a signed-in user's token. Python needs the realtime extra.",
        "The client requests a new ticket on reconnect and refreshes status after subscribing. For API keys, use jobs.result or signed webhooks.",
      ],
      returns:
        "A TypeScript async iterator, Python iterator or Effect Stream of job snapshots. The example prints the status from each update. Stop consuming to close the connection.",
      links: ["jobs.result", "jobs.get", "realtime.create_ticket", "progress"],
      examples: [
        example(
          "Status update",
          "for await (const job of client.jobs.watch(jobId)) {\n  console.log(job.status)\n}",
          'for job in client.jobs.watch(job_id):\n    print(job["status"])',
          "completed",
          'import { Effect, Stream } from "effect"\n\nyield* Stream.runForEach(\n  client.jobs.watch(jobId),\n  job => Effect.log(job.status)\n)',
        ),
      ],
    },
    {
      id: "progress",
      names: ["progress"],
      description: "Summarise a job snapshot without making a request.",
      parameters: [
        "Pass a job from jobs.get, jobs.watch or the job field of a result.",
      ],
      returns:
        "The done, successful and partial flags describe the job status. Percent is rounded down and is null (None in Python) when the total is unknown. A percentage alone cannot confirm success.",
      links: ["jobs.get", "jobs.watch", "jobs.result"],
      examples: [
        example(
          "Progress",
          'import { progress } from "felix-sdk"\n\nprogress(await client.jobs.get(jobId))',
          "from felix_sdk import progress\n\nprogress(client.jobs.get(job_id))",
          progress(outputs["jobs.get"]),
        ),
      ],
    },
    {
      id: "download",
      names: ["download"],
      description: "Stream one file from a signed download URL.",
      parameters: [
        "Choose a link from jobs.listDownloads (jobs.list_downloads in Python). Pass the job’s current run for results or null (None in Python) for the original source.",
        "Use fresh links after expiry. Never attach your API key to a storage request. The example reads a small Markdown file as text.",
      ],
      returns:
        "A ReadableStream in TypeScript, a generator of byte chunks in Python or an Effect Stream. Mismatched runs are rejected before download.",
      links: ["jobs.list_downloads", "jobs.get", "jobs.result"],
      examples: [
        example(
          "Markdown text",
          `import { download } from "felix-sdk"

const job = await client.jobs.get(jobId)
const links = await client.jobs.listDownloads(jobId)
const link = links.find(f => f.file === "document_md")
if (!link) throw new Error("No Markdown available")
const stream = await download(link, job.run)
console.log(await new Response(stream).text())`,
          `from felix_sdk import download

job = client.jobs.get(job_id)
links = client.jobs.list_downloads(job_id)
link = next(f for f in links if f["file"] == "document_md")
data = b"".join(download(link, job["run"]))
print(data.decode("utf-8"))`,
          markdown,
          `import { Stream } from "effect"
import { download } from "felix-sdk/effect"

const job = yield* client.jobs.get(jobId)
const links = yield* client.jobs.listDownloads(jobId)
const link = links.find(f => f.file === "document_md")
if (!link) throw new Error("No Markdown available")
const chunks = yield* Stream.runCollect(download(link, job.run))
const decoder = new TextDecoder()
const text = chunks.map(c => decoder.decode(c, { stream: true }))
console.log(text.join("") + decoder.decode())`,
        ),
      ],
    },
    {
      id: "upload",
      names: ["upload"],
      description: "Send a file using a signed upload form.",
      parameters: [
        "Use the upload field of a raw job creation response. Skip this step when the form is null. Pass a Blob in TypeScript or a local path in Python. The Effect client can wrap the Promise helper from felix-sdk.",
        "The helper posts the signed fields and file directly to storage without your API key. The high-level OCR and embedding methods already upload the input.",
      ],
      returns:
        "No value on success. Keep the ID returned at creation to follow the job.",
      links: ["raw.jobs.create", "jobs.get", "jobs.result"],
      examples: [
        example(
          "Upload",
          'import { upload } from "felix-sdk"\n\nawait upload(form, file)',
          'from felix_sdk import upload\n\nupload(form, "notes.pdf")',
          undefined,
          'import { Effect } from "effect"\nimport { upload } from "felix-sdk"\n\nyield* Effect.tryPromise(signal => upload(form, file, signal))',
        ),
      ],
    },
    {
      id: "verify_webhook",
      names: ["verifyWebhook", "verify_webhook"],
      description: "Authenticate an incoming webhook and read its event.",
      parameters: [
        "Pass the original body bytes, request headers and endpoint signing secret. Do this before parsing or re-encoding the JSON. Keep the signing secret on the server.",
        "Invalid signatures and timestamps outside the five-minute window raise WebhookError.",
      ],
      returns:
        "A delivery ID and a verified event. Deduplicate deliveries by ID before processing. Use the job ID in the event data to fetch the result.",
      links: ["webhooks.create", "jobs.result"],
      examples: [
        example(
          "Delivery",
          'import { verifyWebhook } from "felix-sdk"\n\nawait verifyWebhook(body, headers, secret)',
          "from felix_sdk import verify_webhook\n\nverify_webhook(body, headers, secret)",
          delivery,
          undefined,
          {
            ...delivery,
            event: Schema.decodeUnknownSync(WebhookEvent)(delivery.event),
          },
        ),
      ],
    },
    {
      id: "felix",
      names: ["Felix", "createFelix"],
      description: "Create a client for the public SDK.",
      parameters: [
        "Set FELIX_API_KEY on your server. Set FELIX_BASE_URL to change the API origin, without /v1. Explicit client options take precedence over environment variables.",
        "Use realtimeUrl or realtime_url for subscriptions. A client project filters reads only. Pass the project ID on every submission.",
      ],
      returns:
        "A client with high-level methods and a raw client. The example checks the key’s project grants and scopes.",
      links: ["api_keys.access", "project", "ocr", "embed", "create_client"],
      examples: [
        example(
          "Key grants",
          'import { Felix } from "felix-sdk"\n\nconst client = new Felix()\nawait client.access()',
          "from felix_sdk import Felix\n\nclient = Felix()\nclient.access()",
          outputs["api_keys.access"],
          'import { createFelix } from "felix-sdk/effect"\n\nconst client = yield* createFelix()\nyield* client.access()',
        ),
      ],
    },
    {
      id: "create_client",
      names: ["createClient", "Client"],
      description: "Build a low-level client for direct HTTP operations.",
      parameters: [
        "Pass the HTTPS origin and a token. Use baseUrl in TypeScript and Effect or base_url in Python. Set realtimeUrl or realtime_url for job subscriptions.",
        "You can also use client.raw on an existing Felix client. Use the operation IDs in the HTTP reference with snake_case group and method names. Supply params, query and payload as required.",
      ],
      returns:
        "A client bound to one origin. The example reads the grants of an API key.",
      links: ["api_keys.access", "raw.jobs.create", "felix", "make_client"],
      examples: [
        example(
          "Key grants",
          'import { createClient } from "felix-sdk"\n\nconst raw = createClient({ baseUrl, token })\nawait raw.api_keys.access()',
          "from felix_sdk import Client\n\nraw = Client(base_url=base_url, token=token)\nraw.api_keys.access()",
          outputs["api_keys.access"],
          'import { createClient } from "felix-sdk/effect"\n\nconst raw = yield* createClient({ baseUrl, token })\nyield* raw.api_keys.access()',
        ),
      ],
    },
    {
      id: "make_client",
      names: ["makeClient"],
      description: "Build a low-level Effect client using your own HTTP layer.",
      parameters: [
        "Provide an Effect HttpClient layer, a base URL and a request transform for authentication. Supply realtimeUrl to enable job subscriptions. Use createClient for the built-in authenticated fetch setup.",
      ],
      returns:
        "An Effect that yields a client. The example uses an authenticated HTTP layer to read the key’s grants.",
      links: ["create_client", "api_keys.access"],
      examples: [
        example(
          "Key grants",
          null,
          null,
          outputs["api_keys.access"],
          'import { Effect } from "effect"\nimport { makeClient } from "felix-sdk/effect"\n\nconst raw = yield* makeClient({ baseUrl }).pipe(\n  Effect.provide(authenticatedHttpLayer)\n)\nyield* raw.api_keys.access()',
        ),
      ],
    },
    {
      id: "raw.jobs.create",
      names: ["client.raw.jobs.create"],
      description:
        "Create a job with a signed form or let the raw client upload a file.",
      parameters: [
        "Pass payload alone for a signed form. Use a fresh idempotency key for each new job and reuse it only for an identical retry.",
        "Alternatively, supply kind, project_id and file together, or use texts for embedding. The SDK then sends a capacity hint and handles the upload.",
      ],
      returns:
        "The payload form returns the creation snapshot and a nullable upload form. The file form returns the job snapshot after uploading. For just the ID, use client.ocr or client.embed.",
      links: ["jobs.create", "upload", "ocr", "embed", "jobs.result"],
      examples: [
        example(
          "Signed form",
          `await client.raw.jobs.create({
  payload: ${JSON.stringify(inputs["jobs.create"], null, 2).replaceAll("\n", "\n  ")}
})`,
          `client.raw.jobs.create(payload=${JSON.stringify(inputs["jobs.create"], null, 4)})`,
          outputs["jobs.create"],
          undefined,
          Schema.decodeUnknownSync(NewJob)(outputs["jobs.create"]),
        ),
        example(
          "File upload",
          'await client.raw.jobs.create({\n  kind: "ocr", project_id: projectId, file, file_name: "notes.pdf"\n})',
          'client.raw.jobs.create(\n    kind="ocr", project_id=project_id, file="notes.pdf"\n)',
          outputs["jobs.create"].job,
          undefined,
          Schema.decodeUnknownSync(NewJob)(outputs["jobs.create"]).job,
        ),
      ],
    },
    {
      id: "parse_pages",
      names: ["parsePages"],
      description:
        "Validate and expand a page selection before submitting OCR.",
      parameters: [
        `Pass a comma-separated string of ascending page numbers and ranges, counted from 1. The optional second argument limits the total page count and defaults to ${maxPagesPerJob}.`,
      ],
      returns:
        "An Effect Result containing an ordered array of page numbers or a validation message for invalid, overlapping or repeated ranges. Pass the original string to client.ocr.",
      links: ["ocr"],
      examples: [
        example(
          "Pages",
          null,
          null,
          parsePages("1-3,7"),
          'import { parsePages } from "felix-sdk/effect"\n\nparsePages("1-3,7")',
        ),
      ],
    },
    {
      id: "is_management_scope",
      names: ["isManagementScope"],
      description: "Check whether a key scope is a management scope.",
      parameters: [
        "Pass a KeyScope value, for example one of the scopes returned by client.access().",
      ],
      returns:
        "A boolean classification of the scope. This local check does not test whether the key has that grant.",
      links: ["api_keys.access", "api_keys.create"],
      examples: [
        example(
          "Management scope",
          null,
          null,
          isManagementScope("members:write"),
          'import { isManagementScope } from "felix-sdk/effect"\n\nisManagementScope("members:write")',
        ),
      ],
    },
    {
      id: "list_page",
      names: ["ListPage"],
      description: "Build an Effect schema for a page of API results.",
      parameters: [
        "Supply the Effect schema for one item. The example decodes a page of jobs from JSON.",
      ],
      returns:
        "A schema with an items array and a nullable next_cursor. The example shows a decoded empty final page.",
      links: ["jobs.list", "jobs.iterate"],
      examples: [
        example(
          "Decoded page",
          null,
          null,
          Schema.decodeUnknownSync(ListPage(Job))({
            items: [],
            next_cursor: null,
          }),
          'import { Schema } from "effect"\nimport { Job, ListPage } from "felix-sdk/effect"\n\nconst decode = Schema.decodeUnknownSync(ListPage(Job))\ndecode({ items: [], next_cursor: null })',
        ),
      ],
    },
    ...paged.map(iterator),
  ];
  const examples = methods
    .flatMap((m) => m.examples)
    .filter((e) => "python" in e.code);
  const python = pythonResults(
    Object.fromEntries(examples.map((e, i) => [i, e.output.python ?? null])),
  );
  examples.forEach((e, i) => {
    e.output.python = python[i];
  });
  return methods.map((m) => {
    const names = new Set(m.names);
    if (
      m.id === "jobs.result" ||
      m.id === "jobs.watch" ||
      m.id.includes(".iterate")
    )
      names.add("client.raw." + m.id);
    return { ...m, names: [...names] };
  });
}
