import { descriptions, example } from "./examples.mjs";
/** Select one of the fixed controls in the document. */
const el = (id) => document.getElementById(id);
const spec = await fetch("./openapi.json").then((r) => r.json());
const ops = Object.entries(spec.paths).flatMap(([path, verbs]) =>
  Object.entries(verbs).map(([verb, op]) => ({
    ...op,
    path,
    verb: verb.toUpperCase(),
  })),
);
const schema = spec.components.schemas;
/** Escape contract strings for HTML including quoted values. */
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
/** Convert wire operation identifiers to readable navigation labels. */
const title = (s) =>
  s
    .replaceAll("_", " ")
    .replace(/^./, (x) => x.toUpperCase())
    .replace("Api ", "API ");
/** Show exactly what each sign-in can do, including management permissions. */
function access(a) {
  const rules = {
    permission: "Organisation permission",
    permission_for_all: "To access everyone’s jobs",
    project_role: "Project role",
    others_project_role: "For another member’s job",
    own_only: "Limited to your own resources",
    fresh_sign_in: "Requires a fresh sign-in",
    creates_work: "Subject to work admission checks",
    within_reach: "Limited to the caller’s own grants",
    self_without_permission: "You can act on yourself without this permission",
    fresh_copy_for_keys: "Requires current membership data for keys",
  };
  return (
    "<h2>Access</h2><p>" +
    (a.key_scopes
      ? "Bearer token or an API key with the applicable scope (" +
        a.key_scopes.map((k) => "<code>" + esc(k) + "</code>").join(" or ") +
        ")."
      : "Requires a signed-in person’s bearer token. An API key cannot call this route.") +
    "</p>" +
    Object.entries(rules)
      .filter(([k]) => a[k])
      .map(
        ([k, label]) =>
          "<p>" +
          label +
          (a[k] === true ? "." : " <code>" + esc(a[k]) + "</code>") +
          "</p>",
      )
      .join("")
  );
}
/** Resolve a reference or describe a primitive without hiding nullable alternatives. */
function kind(s) {
  if (s.$ref) return s.$ref.split("/").pop();
  if (s.enum) return s.enum.map(String).join(" | ");
  if (s.anyOf) return s.anyOf.map(kind).join(" | ");
  if (s.items) return "array of " + kind(s.items);
  return s.type ?? "any value";
}
/** Render the complete contract for nested requests and responses. */
function fields(s) {
  if (s.$ref) return fields(schema[kind(s)]);
  if (s.anyOf)
    return s.anyOf
      .map((v, i) =>
        field(v.properties?.kind?.enum?.[0] ?? "Option " + (i + 1), v),
      )
      .join("");
  if (s.items) return fields(s.items);
  const constraints = Object.entries(s)
    .filter(([k]) =>
      [
        "minimum",
        "maximum",
        "minLength",
        "maxLength",
        "minItems",
        "maxItems",
        "uniqueItems",
        "pattern",
        "description",
      ].includes(k),
    )
    .map(([k, v]) => "<p>" + k + " <code>" + esc(v) + "</code></p>")
    .join("");
  return (
    constraints +
    Object.entries(s.properties ?? {})
      .map(([k, v]) => field(k, v, s.required?.includes(k)))
      .join("") +
    (typeof s.additionalProperties === "object"
      ? field("Each value", s.additionalProperties)
      : "")
  );
}
/** Render one parameter with its presence requirement. */
function field(name, s, required = false) {
  return (
    "<details><summary>" +
    esc(name) +
    " <span>" +
    esc(kind(s)) +
    "</span>" +
    (required ? "<b>required</b>" : "") +
    "</summary>" +
    (fields(s) || "<p>" + esc(kind(s)) + "</p>") +
    "</details>"
  );
}
const start = `<div class="eyebrow">Developer guide / 01</div><h1>From a file to<br>structured text.</h1>
<p class="lede">Upload a document, follow the job and download the result. Use this guide for your first request or browse all ${ops.length} operations.</p>
<div class="path"><b>POST</b>/v1/jobs</div>
<h2>Before you start</h2>
<p>Use the HTTPS origin for your Felix environment as <code>FELIX_BASE_URL</code>, without <code>/v1</code>. Store your token in <code>FELIX_TOKEN</code> on the server. Keep it out of browser bundles, logs and source control.</p>
<p>Create a key in the dashboard with OCR or embedding access and a project grant. Use the identity filter to see calls for a particular scope. Keys cannot list projects or call me.get. Test a job key with <a href="#jobs.list">jobs.list</a> using your project ID. An empty list can be a successful response.</p>
<p>These clients are preview builds. <a href="https://github.com/FelixResearchOrg/felix-sdk#installation">Build from source</a> or choose curl. Registry packages have not been released.</p>
<h2>Process a document</h2><ol>
<li>Set <code>FELIX_PROJECT_ID</code> to a project where your key can contribute. Use the <code>ocr</code> scope for documents or <code>embed</code> for embeddings.</li>
<li>Pass the file, project and kind to <a href="#jobs.create">jobs.create</a>. The SDK sends a best-effort <a href="#jobs.hint">hint</a> and handles the signed upload. For embeddings choose <code>embedding</code> and provide <code>texts</code> with one nonblank string per row or a UTF-8 file with one input per line.</li>
<li>Save the job ID. Upload has finished but the creation snapshot may still say <code>awaiting_upload</code>. Check <a href="#jobs.get">jobs.get</a> or listen for <a href="#events">events</a>. Check for partial failures and use <a href="#jobs.list_downloads">jobs.list_downloads</a> for fresh links.</li></ol>
<h2>Get the finished result</h2><p>Use <code>jobs.get(id)</code> for one status check. <code>jobs.result(id)</code> waits up to five minutes by default and returns job details with the downloaded files. Check the outcome for partial or unsuccessful work. OCR returns JSON and Markdown, including failed page numbers in <code>document.failed</code>. Embeddings return a summary and decoded vectors. Rows in <code>summary.missing</code> retain their positions as NaNs.</p>
<p>Result links identify their producing run. While a retry is processing, the previous results can still be available. The SDK refuses a result that lacks the expected run number. Find <a href="https://github.com/FelixResearchOrg/felix-sdk#pages-recovery-and-access">examples for recovery and administration</a> in the SDK guide.</p>
<p>Each new file call generates a key. For safe retries supply your own saved <code>idempotency_key</code> from the first call and reuse it only with identical options and bytes. On upload failure check the existing job via <code>UploadError.job_id</code>.</p>
<p>Using curl or the SDK’s <code>payload</code> form? Send the full job metadata. If the response includes an upload, POST every supplied field to its URL with the file last as <code>file</code>. Never send Felix credentials to storage.</p>
<h2>Pages and errors</h2><p>The SDK’s <code>jobs.iterate</code> accepts numeric limits and requests the next page only when needed. For manual pagination pass <code>next_cursor</code> as <code>cursor</code> until it is null. Use the same filters. The default page size is 50 and the maximum is 100.</p><p>Failed calls expose the HTTP status and, when supplied, a problem with a stable code and request ID. Respect rate limits. Reconcile uncertain changes before retrying. Credit amounts are decimal strings.</p>`;
const events = `<div class="eyebrow">Developer guide / 02</div><h1>Events and webhooks</h1><p class="lede">Use a WebSocket for an open job page or register an HTTPS receiver for background updates.</p><div class="path">job.progress &nbsp; / &nbsp; job.ended</div>
<h2>Follow a job in the SDK</h2><p>For a signed-in user set <code>realtimeUrl</code> or Python’s <code>realtime_url</code> to your secure WebSocket address. <code>jobs.watch(id)</code> returns an async iterator, Effect Stream or synchronous Python iterator. Python needs the optional <code>realtime</code> extra. The client reconnects with a fresh ticket and reads current state after subscription. Use <code>jobs.result(id)</code> to fetch files separately.</p>
<p>API keys can use polling or signed webhooks. Pass the raw bytes, headers and signing secret to <code>verifyWebhook</code> or <code>verify_webhook</code>. Store the delivery ID before acknowledging. The verifier accepts timestamps within five minutes.</p>
<h2>Manual WebSocket</h2><p>As a signed-in person, <a href="#realtime.create_ticket">request a ticket</a> and connect to your environment’s secure WebSocket address with the ticket as the <code>ticket</code> query parameter. Do not log this URL.</p>
<p>Send the subscription shown here. Wait for <code>subscribed</code>. Send a <code>connection</code> channel <code>ping</code> every four minutes while idle. After disconnecting, request a new ticket, subscribe again and refresh the job.</p>
<h2>Signed callbacks</h2><p><a href="#webhooks.create">Register a webhook</a> and store its signing secret. Progress is optional at 25%, 50% and 75%. An ending event reports the job ID and outcome.</p>
<p>Check the timestamp against your clock. Decode the base64 key after <code>whsec_</code>. Compute HMAC-SHA256 over <code>webhook-id.webhook-timestamp.</code> followed by the original request bytes, using the two header values and literal dots.</p>
<p>Compare the base64 digest in constant time against the <code>v1,</code> signatures in the space-separated <code>webhook-signature</code> header. Reject stale or invalid requests. Deduplicate by <code>webhook-id</code> and return a 2xx after recording the event. Delivery may repeat.</p>`;
const snippets = {
  typescript: `import { openAsBlob } from 'node:fs'
import { createClient } from 'felix-sdk'

const client = createClient({
  baseUrl: process.env.FELIX_BASE_URL!,
  token: process.env.FELIX_TOKEN!,
})

const job = await client.jobs.create({
  project_id: process.env.FELIX_PROJECT_ID!,
  kind: 'ocr',
  file: await openAsBlob('notes.pdf'),
  file_name: 'notes.pdf'
})
const result = await client.jobs.result(job.id)
console.log(result.outcome)`,
  python: `import os
from felix_sdk import Client

client = Client(
    base_url=os.environ["FELIX_BASE_URL"],
    token=os.environ["FELIX_TOKEN"],
)

job = client.jobs.create(
    project_id=os.environ["FELIX_PROJECT_ID"],
    kind="ocr",
    file="notes.pdf",
)
result = client.jobs.result(job["id"])
print(result.outcome)`,
  effect: `import { openAsBlob } from 'node:fs'
import { Effect } from 'effect'
import { createClient } from 'felix-sdk/effect'

const file = await openAsBlob('notes.pdf')
const submit = Effect.gen(function* () {
  const client = yield* createClient({
    baseUrl: process.env.FELIX_BASE_URL!,
    token: process.env.FELIX_TOKEN!,
  })
  const job = yield* client.jobs.create({
    project_id: process.env.FELIX_PROJECT_ID!,
    kind: 'ocr', file, file_name: 'notes.pdf'
  })
  return yield* client.jobs.result(job.id)
})
const result = await Effect.runPromise(submit)
console.log(result.outcome)`,
  curl: example(
    ops.find((op) => op.operationId === "jobs.create"),
    "curl",
  ),
};
/** Keep the URL a stable link to one operation. */
function render() {
  const name = location.hash.slice(1),
    op = ops.find((o) => o.operationId === name);
  const lang = el("lang").value;
  const body = op?.requestBody?.content["application/json"].schema;
  const key = op ? name : name === "events" ? "events" : "start";
  el("article").innerHTML = !op
    ? key === "events"
      ? events
      : start
    : `
 <div class="eyebrow">${esc(name.split(".")[0].replaceAll("_", " "))} / v1</div>
 <h1>${esc(title(name.split(".")[1]))}</h1>
 <p class="lede">${esc(descriptions[name])}</p>
 <div class="path"><b>${op.verb}</b>${esc(op.path)}</div>
 ${op.description ? "<p>" + esc(op.description).replaceAll(/`([^`]+)`/g, "<code>$1</code>") + "</p>" : ""}
 ${access(op["x-access"])}
 ${["path", "query"]
   .map((where) => {
     const ps = op.parameters.filter((p) => p.in === where);
     return ps.length
       ? "<h2>" +
           title(where) +
           " parameters</h2>" +
           ps.map((p) => field(p.name, p.schema, p.required)).join("")
       : "";
   })
   .join("")}
 ${body ? "<h2>JSON body</h2>" + fields(body) : ""}
 <h2>Responses</h2>${Object.entries(op.responses)
   .map(([status, r]) => {
     const result = Object.values(r.content ?? {})[0]?.schema;
     return (
       "<details " +
       (status.startsWith("2") ? "open" : "") +
       "><summary>" +
       status +
       " <span>" +
       esc(r.description) +
       "</span></summary>" +
       (result ? fields(result) : "<p>No response body.</p>") +
       "</details>"
     );
   })
   .join("")}`;
  el("lang").hidden = key === "events";
  const code = op
    ? example(op, lang)
    : key === "events"
      ? JSON.stringify(
          {
            channel: "jobs",
            action: "subscribe",
            job_id: "019afc3e-8c4b-7d2a-9f3e-2b6c1d0e4f5b",
          },
          null,
          2,
        )
      : snippets[lang];
  el("code").innerHTML = esc(code).replace(
    /("[^\"\n]*"|'[^'\n]*'|\b(?:import|const|yield|from|await|return)\b)/g,
    (match) =>
      /^['"]/.test(match)
        ? "<em>" + match + "</em>"
        : '<span class="keyword">' + match + "</span>",
  );
  el("caption").innerHTML =
    key === "events"
      ? "Subscribe with your own job ID."
      : op
        ? 'Replace sample values before sending. <a href="#start">Client setup ↗</a>'
        : lang === "curl"
          ? "Create the job, then post the signed form separately."
          : "Submit notes.pdf and wait for its results.";
  document.title =
    (op ? name : key === "events" ? "Events" : "Quickstart") + " · Felix API";
  for (const link of el("nav").querySelectorAll("a"))
    if (link.hash === "#" + key) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
}
/** Search by operation, path or HTTP verb. */
function navigation() {
  const q = el("filter").value.trim().toLowerCase().replaceAll(" ", "_");
  let last = "",
    html =
      '<a href="#start">Quickstart</a><a href="#events">Events and webhooks</a>';
  for (const op of ops) {
    const [group, name] = op.operationId.split(".");
    const identity = el("identity").value;
    const scopes = op["x-access"].key_scopes ?? [];
    if (
      identity === "key"
        ? !scopes.length
        : identity !== "person" && !scopes.includes(identity)
    )
      continue;
    if (
      ![op.operationId, op.path, op.verb].some((t) =>
        t.toLowerCase().includes(q),
      )
    )
      continue;
    if (group !== last) html += "<h2>" + title(group) + "</h2>";
    html += '<a href="#' + op.operationId + '">' + title(name) + "</a>";
    last = group;
  }
  el("nav").innerHTML = html + (last ? "" : "<p>No matching operations.</p>");
  render();
}
/** Keep phone navigation out of the reading area when closed. */
function menu(open) {
  el("sidebar").classList.toggle("open", open);
  el("menu").setAttribute("aria-expanded", String(open));
}
el("identity").onchange = navigation;
el("filter").oninput = navigation;
el("menu").onclick = () => menu(!el("sidebar").classList.contains("open"));
el("nav").onclick = (e) => {
  if (e.target.closest("a")) menu(false);
};
el("lang").onchange = render;
el("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(el("code").textContent);
    el("copy").textContent = "Copied";
  } catch {
    el("copy").textContent = "Select text instead";
  }
  setTimeout(() => (el("copy").textContent = "Copy code"), 1700);
};
window.onhashchange = () => {
  render();
  window.scrollTo(0, 0);
  el("content").focus({ preventScroll: true });
};
window.onkeydown = (e) => {
  if (e.key === "/" && e.target !== el("filter")) {
    e.preventDefault();
    menu(true);
    el("filter").focus();
  }
  if (e.key === "Escape") {
    menu(false);
    el("filter").blur();
  }
};
navigation();
