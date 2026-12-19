/** Public example fixtures. Replace the sample identifiers with your own. */
export const id = "019afc3e-8c4b-7d2a-9f3e-2b6c1d0e4f5b";
export const subscription = JSON.stringify(
  { channel: "jobs", action: "subscribe", job_id: id },
  null,
  2,
);
const project_id = id,
  job_id = id;
export const inputs = {
  "organisation.update": { credit_warning_percent: 20 },
  "members.invite": { email: "colleague@example.org", role_id: id },
  "members.update": { role_id: id },
  "roles.create": { name: "Reviewer", permissions: ["jobs:read-all"] },
  "roles.update": { name: "Project reviewer", permissions: ["jobs:read-all"] },
  "projects.create": { name: "Field notes" },
  "projects.update": { name: "Reviewed notes" },
  "projects.set_member": { role: "view" },
  "api_keys.create": {
    name: "Notebook",
    scopes: ["ocr"],
    projects: [{ project_id, role: "contribute" }],
  },
  "webhooks.create": {
    url: "https://example.org/events",
    name: "Job updates",
    progress_events: true,
  },
  "webhooks.update": { enabled: true },
  "jobs.index": { idempotency_key: "index-notes-1" },
  "jobs.hint": { project_id, kind: "ocr" },
  "jobs.create": {
    kind: "ocr",
    project_id,
    model: "felix-ocr-1",
    file_name: "notes.pdf",
    idempotency_key: "field-notes-2026-12-13-1",
  },
  "jobs.delete_many": { job_ids: [job_id] },
  "jobs.grant_support": { length_seconds: 3600 },
  "search.search": { query: '"tide tables"', project_id, limit: 5 },
};
export const descriptions = {
  "me.get": "Read the current person, their organisation and permissions.",
  "organisation.get": "Read the organisation settings and deletion status.",
  "organisation.update":
    "Change settings. Reducing retention may remove old jobs. Review the affected count before confirming.",
  "organisation.delete":
    "Schedule deletion of this organisation. Access stops immediately for its members.",
  "organisation.cancel_deletion":
    "Withdraw a pending deletion before erasure starts.",
  "members.list": "Read a page of members and their roles.",
  "members.invite": "Invite one colleague with an existing role.",
  "members.update": "Change the role of an existing member.",
  "members.remove": "Remove a member and end their access.",
  "roles.list": "List built-in and custom roles.",
  "roles.create": "Define a role with a specific set of permissions.",
  "roles.update": "Replace the name and permissions of a custom role.",
  "roles.delete": "Remove an unused custom role.",
  "projects.list":
    "List accessible projects. Set being_deleted to true to find pending deletions.",
  "projects.create":
    "Create a project for grouping jobs and controlling access.",
  "projects.get": "Read the project and your effective access.",
  "projects.update": "Update a project name or its shared role.",
  "projects.delete": "Schedule removal of a project and the jobs it contains.",
  "projects.cancel_deletion":
    "Restore a project before its deletion completes.",
  "projects.list_members": "List direct grants on this project.",
  "projects.set_member":
    "Set one member’s project role to view, contribute or manage.",
  "projects.remove_member":
    "Remove a direct grant. Access through the shared project role can remain.",
  "api_keys.access":
    "Inspect the effective scopes and project grants of the calling key, including project names. The plan, credit balance and job state can still restrict a request.",
  "jobs.index":
    "Create a separately billed search index for a completed OCR job. Requires Team, permission to run jobs and at least contribution access to the project. Available when indexing is enabled. After retrying OCR, delete the existing index before requesting a new one.",
  "api_keys.list": "List key metadata. Secret values appear only at creation.",
  "api_keys.create":
    "Issue a scoped key. Save the secret immediately in a secret manager.",
  "api_keys.revoke": "Stop a key from authorising new requests.",
  "webhooks.list": "Inspect registered endpoints and their delivery health.",
  "webhooks.create":
    "Register an HTTPS receiver. Capture the signing secret once and verify incoming messages before using them.",
  "webhooks.update":
    "Edit a destination, change progress notifications or enable delivery again.",
  "webhooks.delete": "Remove an endpoint from future deliveries.",
  "webhooks.rotate_secret":
    "Replace a signing secret. Save the new value before leaving this flow.",
  "audit.list": "Read a page of activity for the organisation.",
  "jobs.hint":
    "Send a hint as soon as a valid file is selected. Start the upload independently.",
  "jobs.create":
    "Pass a project ID on every call to client.ocr for documents or client.embed for text. Each uploads its input and returns the job ID. With HTTP, post the returned fields and then the file to the signed URL. Reuse the same idempotency key and identical input after an uncertain response.",
  "jobs.list":
    "List the jobs this caller can see. Filter by project to narrow the results.",
  "jobs.get_result":
    "Read one result file. The raw SDK call exposes the redirect headers. Use client.jobs.result to wait and download automatically. The curl example follows the redirect for a finished OCR job.",
  "jobs.get":
    "Check status, progress and the current run. This response contains job metadata only. To read the OCR document, use client.jobs.result(jobId) in the SDK or GET /v1/jobs/{job_id}/result over HTTP.",
  "jobs.delete":
    "Delete the job and schedule removal of its files. This cannot be undone.",
  "jobs.list_downloads":
    "Fetch short-lived download URLs. For OCR, download document_json or document_md from its signed URL without sending your Felix API key. Match the file’s run to the job’s current run. The shared source has a null run. Request fresh links when they expire.",
  "jobs.cancel":
    "Request cancellation. Read the final outcome before deciding what work was billed.",
  "jobs.retry":
    "Start another billable run of a failed job or one completed with errors. The source must still be available. Indexing jobs cannot be retried.",
  "jobs.delete_many":
    "Delete the specified jobs. Check every ID before sending.",
  "jobs.grant_support": "Grant temporary access to one job for Felix support.",
  "jobs.list_support_grants": "Inspect support access granted for one job.",
  "jobs.end_support_grant": "End an existing support grant before it expires.",
  "search.search":
    "Find published passages by keyword on the Team plan. Quote exact phrases and choose at most one project inclusion or exclusion. Requires search to be enabled.",
  "credits.balance":
    "Read shared credits and any personal allowance. Keep decimal strings exact.",
  "credits.list_entries":
    "Read grants, purchases and transfers for credit accounts.",
  "credits.list_usage":
    "Inspect run outcomes and measured work, optionally filtered by project or job. Match the run when accounting for retries.",
  "billing.take_team_plan":
    "Start the team subscription flow. Check the terms before confirming any purchase.",
  "billing.leave_team_plan":
    "Request a move off the team plan. Review the effect on collaboration and retention first.",
  "billing.buy_credits":
    "Open the credit purchase flow. A checkout link does not confirm payment.",
  "billing.open_portal": "Request a short-lived link to the billing portal.",
  "billing.list_seats": "List the organisation’s seats and allocations.",
  "realtime.create_ticket":
    "Request a single-use WebSocket ticket. Connect promptly, discard it and request a new one on reconnect.",
};
/** Convert wire names to the JavaScript client spelling. */
export function camel(name) {
  return name.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}

/** Derive the example method and searchable names from the same SDK mapping. */
function facade(key, python) {
  const special = {
    "api_keys.access": "access",
    "jobs.index": "index",
    "jobs.create": "ocr",
    "jobs.hint": "raw.jobs.hint",
    "jobs.get_result": "raw.jobs.get_result",
    "search.search": "search",
  };
  return special[key] ?? (python ? key : camel(key));
}

/** Include both public facades and the raw operation, even when names overlap. */
export function sdkNames(key) {
  return [
    ...new Set([facade(key, false), facade(key, true), "raw." + key]),
  ].map((name) => "client." + name);
}

/** Build one call from the same operation metadata used to generate the clients. */
export function example(op, lang) {
  const { operationId: key, parameters, path, verb } = op;
  const params = Object.fromEntries(
    parameters.filter((p) => p.in === "path").map((p) => [p.name, id]),
  );
  const options = {};
  if (Object.keys(params).length) options.params = params;
  if (parameters.some((p) => p.name === "limit"))
    options.query = { limit: "20" };
  if (inputs[key]) options.payload = inputs[key];
  const show = (v) => JSON.stringify(v, null, 2);
  if (lang === "curl") {
    const dest =
      path.replace(/\{\w+\}/g, id) + (options.query ? "?limit=20" : "");
    return [
      (key === "jobs.get_result"
        ? "curl --location --proto-redir =https"
        : "curl -X " + verb) +
        ' "$FELIX_BASE_URL' +
        dest +
        '"',
      '-H "Authorization: Bearer $FELIX_API_KEY"',
      ...(inputs[key]
        ? [
            "-H 'Content-Type: application/json'",
            "--data '" + show(inputs[key]) + "'",
          ]
        : []),
    ].join(" \\\n  ");
  }
  const python = lang === "python";
  const prefix = python
    ? "client."
    : lang === "effect"
      ? "yield* client."
      : "await client.";
  const args = Object.values(params).map(show);
  const body = { ...inputs[key] };
  const method = facade(key, python);
  if (key === "jobs.get_result") {
    return (
      prefix +
      method +
      "(" +
      (python ? "params=" + show(params) : show({ params, query: {} })) +
      ")"
    );
  }
  if (key === "jobs.create") {
    args.push(show(body.file_name));
    for (const k of ["kind", "model", "file_name"]) delete body[k];
  }
  if (key === "jobs.hint") {
    args.push(python ? "payload=" + show(body) : show({ payload: body }));
  } else {
    if (key === "search.search") {
      args.push(show(body.query));
      delete body.query;
    }
    if (options.query) body.limit = 20;
    if (python) {
      for (const [k, v] of Object.entries(body))
        args.push(k + "=" + (v === true ? "True" : show(v)));
    } else if (Object.keys(body).length) {
      args.push(
        show(
          Object.fromEntries(
            Object.entries(body).map(([k, v]) => [camel(k), v]),
          ),
        ).replace(/^([ ]*)"([a-zA-Z]+)":/gm, "$1$2:"),
      );
    }
  }
  const call = prefix + method + "(";
  const joined = args.join(", ");
  return (
    call +
    (call.length + joined.length > 60 || joined.includes("\n")
      ? "\n  " + args.join(",\n").replaceAll("\n", "\n  ") + "\n"
      : joined) +
    ")"
  );
}

/** Pair the client setup examples with the contract’s current HTTP request. */
export function quickstart(ops) {
  return {
    typescript: `import { Felix } from 'felix-sdk'

const client = new Felix()
const projectId = '${project_id}' // Replace with your project ID
const jobId = await client.ocr('notes.pdf', { projectId })
const result = await client.jobs.result(jobId)
console.log(result.outcome)`,
    python: `from felix_sdk import Felix

client = Felix()
project_id = "${project_id}"  # Replace with your project ID
job_id = client.ocr("notes.pdf", project_id=project_id)
result = client.jobs.result(job_id)
print(result.outcome)`,
    effect: `import { Effect } from 'effect'
import { createFelix } from 'felix-sdk/effect'

const submit = Effect.gen(function* () {
  const client = yield* createFelix()
  const projectId = '${project_id}' // Replace with your project ID
  const jobId = yield* client.ocr('notes.pdf', { projectId })
  return yield* client.jobs.result(jobId)
})
const result = await Effect.runPromise(submit)
console.log(result.outcome)`,
    curl: example(
      ops.find((op) => op.operationId === "jobs.create"),
      "curl",
    ),
  };
}
