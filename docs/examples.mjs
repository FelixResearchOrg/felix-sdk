/** Public example fixtures. Replace the sample identifiers with your own. */
export const id = "019afc3e-8c4b-7d2a-9f3e-2b6c1d0e4f5b";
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
    "The SDK accepts file or texts directly. With the HTTP body below, post the returned fields and then the file to the signed URL. Direct indexing is currently unavailable. Reuse the same idempotency key and identical input after an uncertain response.",
  "jobs.list":
    "List the jobs this caller can see. Filter by project to narrow the results.",
  "jobs.get":
    "Read current progress, status and the run number. Treat this response as authoritative after reconnecting.",
  "jobs.delete":
    "Delete the job and schedule removal of its files. This cannot be undone.",
  "jobs.list_downloads":
    "Fetch short-lived download URLs. Check the producing run before using results during a retry. The shared source has a null run. Request fresh links when they expire.",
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
      "curl -X " + verb + ' "$FELIX_BASE_URL' + dest + '"',
      '-H "Authorization: Bearer $FELIX_TOKEN"',
      ...(inputs[key]
        ? [
            "-H 'Content-Type: application/json'",
            "--data '" + show(inputs[key]) + "'",
          ]
        : []),
    ].join(" \\\n  ");
  }
  if (lang === "python") {
    const args = Object.entries(options)
      .map(([k, v]) => k + "=" + show(v).replaceAll(": true", ": True"))
      .join(",\n");
    return (
      "client." +
      key +
      "(" +
      (args ? "\n    " + args.replaceAll("\n", "\n    ") + "\n" : "") +
      ")"
    );
  }
  if (lang === "effect" && options.query) options.query.limit = 20;
  const call =
    "client." +
    key +
    "(" +
    (Object.keys(options).length ? show(options) : "") +
    ")";
  return (lang === "effect" ? "yield* " : "await ") + call;
}
