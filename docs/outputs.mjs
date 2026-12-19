import { id, inputs } from "./examples.mjs";

// Synthetic wire values only. Links and credentials are deliberately unusable.
const created_at = "2026-12-14T10:00:00Z";
const ended_at = "2026-12-14T10:02:00Z";
const expires_at = "2026-12-14T11:00:00Z";
const erase_after = "2026-12-21T10:00:00Z";
const person = {
  email: "alex@example.org",
  first_name: "Alex",
  last_name: "Lee",
};
const account = { id, name: "Field research", plan: "team" };
const organisation = {
  ...account,
  retention_days: 7,
  ...inputs["organisation.update"],
  left_team_plan_at: null,
  suspension_reason: null,
  erase_after: null,
};
const member = {
  user_id: id,
  ...person,
  ...inputs["members.update"],
  joined_at: created_at,
};
const role = { id, ...inputs["roles.create"], built_in: false };
const project = {
  id,
  ...inputs["projects.create"],
  shared_role: null,
  caller_role: "manage",
  grantable_role: "manage",
  erase_after: null,
  created_at,
};
const projectMember = {
  user_id: id,
  ...person,
  ...inputs["projects.set_member"],
};
const key = {
  id,
  ...inputs["api_keys.create"],
  prefix: "example",
  created_by: id,
  expires_at: null,
  last_used_at: null,
  revoked_at: null,
  created_at,
};
const webhook = {
  id,
  ...inputs["webhooks.create"],
  failing_since: null,
  disabled_at: null,
  created_at,
};
const secret = { signing_secret: "whsec_" + "EXAMPLE0".repeat(4) };
const { project_id, kind, model, file_name } = inputs["jobs.create"];
const job = {
  id,
  kind,
  project_id,
  model,
  status: "awaiting_upload",
  status_reason: null,
  status_page: null,
  run: 1,
  file_name,
  file_bytes: null,
  media_type: null,
  pages: null,
  part_count: null,
  parts_done: 0,
  run_started_at: null,
  searchable_run: null,
  source_job_id: null,
  created_by: id,
  api_key_id: null,
  created_at,
  ended_at: null,
  delete_after: null,
};
const checked = {
  ...job,
  file_bytes: 42180,
  media_type: "application/pdf",
  part_count: 3,
};
const completed = {
  ...checked,
  run_started_at: created_at,
  status: "completed",
  parts_done: 3,
  ended_at,
};
const grant = {
  id,
  job_id: id,
  granted_by: id,
  expires_at,
  ended_at: null,
  created_at,
};
const checkout = { url: "https://billing.example.org/checkout" };

/** Show a single result on the last page of a cursor-based list. */
function page(item) {
  return { items: [item], next_cursor: null };
}

export const subscribed = { channel: "jobs", type: "subscribed", job_id: id };

// Operations with a 204 response have no JSON value.
/** One synthetic document shared by the result and file examples. */
export const ocrDocument = {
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
};

export const outputs = {
  "me.get": {
    user: { id, ...person },
    organisation: account,
    role_id: id,
    role_name: role.name,
    permissions: role.permissions,
  },
  "organisation.get": organisation,
  "organisation.update": organisation,
  "organisation.delete": { ...organisation, erase_after },
  "organisation.cancel_deletion": organisation,
  "members.list": page(member),
  "members.update": member,
  "roles.list": [role],
  "roles.create": role,
  "roles.update": { ...role, ...inputs["roles.update"] },
  "projects.list": page(project),
  "projects.create": project,
  "projects.get": project,
  "projects.update": { ...project, ...inputs["projects.update"] },
  "projects.delete": { ...project, erase_after },
  "projects.cancel_deletion": project,
  "projects.list_members": [projectMember],
  "projects.set_member": projectMember,
  "api_keys.access": {
    scopes: ["ocr", "embed", "index", "search"],
    projects: [{ project_id: id, name: "Field research", role: "contribute" }],
  },
  "api_keys.list": page(key),
  "api_keys.create": { ...key, value: "<one-time API key>" },
  "api_keys.revoke": { ...key, revoked_at: ended_at },
  "webhooks.list": [webhook],
  "webhooks.create": { ...webhook, ...secret },
  "webhooks.update": webhook,
  "webhooks.rotate_secret": secret,
  "audit.list": page({
    id,
    created_at,
    actor: { kind: "member", user_id: id },
    action: "project.create",
    target_kind: "project",
    target_id: project_id,
    ip_address: "192.0.2.1",
    detail: null,
  }),
  "jobs.index": { id: "019afc3e-8c4b-7d2a-9f3e-2b6c1d0e4f5c" },
  "jobs.create": {
    job,
    upload: {
      url: "https://storage.example.org/upload",
      fields: { key: "example/source", policy: "<signed policy>" },
      max_bytes: 200000000,
      expires_at,
    },
  },
  "jobs.list": page(completed),
  "jobs.get": completed,
  "jobs.get_result": {
    body: undefined,
    headers: {
      location: "https://storage.example.org/document.json",
      "x-felix-run": String(completed.run),
    },
  },
  "jobs.list_downloads": [
    {
      run: null,
      file: "source",
      url: "https://storage.example.org/notes.pdf",
      expires_at,
    },
    {
      run: 1,
      file: "document_json",
      url: "https://storage.example.org/document.json",
      expires_at,
    },
    {
      run: 1,
      file: "document_md",
      url: "https://storage.example.org/document.md",
      expires_at,
    },
  ],
  "jobs.cancel": { ...checked, status: "cancelled", ended_at },
  "jobs.retry": { ...checked, status: "queued", run: 2 },
  "jobs.grant_support": grant,
  "jobs.list_support_grants": [grant],
  "jobs.end_support_grant": { ...grant, ended_at },
  "search.search": {
    searched_by: "keywords",
    results: [
      {
        job_id: id,
        project_id,
        page: 1,
        position: 0,
        kind: "paragraph",
        text: "Consult the tide tables before departure.",
      },
    ],
  },
  "credits.balance": { shared: "125.5", own: "40" },
  "credits.list_entries": page({
    id,
    kind: "grant",
    amount: "100",
    seat_id: null,
    from_seat_id: null,
    user_id: null,
    created_at,
  }),
  "credits.list_usage": page({
    id,
    job_id: id,
    run: 1,
    project_id,
    kind,
    model,
    outcome: "completed",
    pages: completed.parts_done,
    failed_pages: 0,
    tokens: 0,
    user_id: id,
    api_key_id: null,
    credits_charged: "3",
    started_at: created_at,
    ended_at,
  }),
  "billing.take_team_plan": checkout,
  "billing.leave_team_plan": {
    ...organisation,
    plan: "individual",
    left_team_plan_at: ended_at,
  },
  "billing.buy_credits": checkout,
  "billing.open_portal": { url: "https://billing.example.org/portal" },
  "billing.list_seats": [{ id, user_id: id, monthly_credits: "1000" }],
  "realtime.create_ticket": {
    ticket: "<single-use ticket>",
    expires_at: "2026-12-14T10:00:30Z",
  },
};
