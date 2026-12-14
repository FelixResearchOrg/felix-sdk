import assert from "node:assert/strict";
import { test } from "node:test";
import { Effect } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { createClient, UploadError } from "felix-sdk";
import { makeClient } from "felix-sdk/effect";
import { id } from "../docs/examples.mjs";

const baseUrl = "https://api.example.org";
const now = "2026-01-01T00:00:00Z";
const upload = {
  url: "https://storage.example.org/upload",
  fields: { key: "test", "Content-Type": "application/octet-stream" },
  max_bytes: 500,
  expires_at: now,
};

/** Return a complete wire response so Effect must actually decode the contract. */
function response(input, status = "awaiting_upload") {
  const job = {
    id,
    project_id: id,
    kind: input.kind,
    model: input.model,
    file_name: input.file_name,
    status,
    status_reason: null,
    status_page: null,
    run: 1,
    file_bytes: null,
    media_type: null,
    pages: input.pages ?? null,
    part_count: null,
    parts_done: 0,
    index_when_done: false,
    searchable_run: null,
    source_job_id: null,
    created_by: id,
    api_key_id: null,
    created_at: now,
    ended_at: null,
    delete_after: null,
  };
  return Response.json({
    job,
    upload: status === "awaiting_upload" ? upload : null,
  });
}

for (const mode of ["promise", "effect"]) {
  test(
    mode +
      " submits metadata, then only the signed form and original file, and skips a replay",
    async (t) => {
      const seen = [],
        forms = [],
        hints = [];
      t.mock.method(globalThis, "fetch", async (url, init) => {
        if (String(url) === upload.url) {
          forms.push(init);
          return new Response(null, { status: 204 });
        }
        assert.equal(
          new Headers(init.headers).get("authorization"),
          "Bearer demo",
        );
        const input = JSON.parse(init.body);
        if (String(url).endsWith("/hint")) {
          hints.push(input);
          return new Response(null, { status: 503 });
        }
        seen.push(input);
        return response(
          input,
          seen.length === 3 ? "running" : "awaiting_upload",
        );
      });
      const run = (fx) =>
        Effect.runPromise(fx.pipe(Effect.provide(FetchHttpClient.layer)));
      const client =
        mode === "promise"
          ? createClient({ baseUrl, token: "demo" })
          : await run(
              makeClient({
                baseUrl,
                transformClient: HttpClient.mapRequest((req) =>
                  HttpClientRequest.bearerToken(req, "demo"),
                ),
              }),
            );
      const create = (opts) =>
        mode === "promise"
          ? client.jobs.create(opts)
          : run(client.jobs.create(opts));
      const file = new File(["sample"], "notes.pdf");
      const options = {
        file,
        kind: "ocr",
        project_id: id,
        pages: "1-3",
        idempotency_key: "one",
      };
      assert.equal((await create(options)).id, id);
      assert.equal(
        (
          await create({
            file: new Blob(["hello"]),
            kind: "embedding",
            project_id: id,
          })
        ).kind,
        "embedding",
      );
      assert.equal((await create(options)).status, "running");
      assert.deepEqual(seen[0], {
        kind: "ocr",
        project_id: id,
        file_name: "notes.pdf",
        model: "felix-ocr-1",
        pages: "1-3",
        idempotency_key: "one",
      });
      assert.equal(seen[1].model, "felix-embed-1");
      assert.ok(seen[1].idempotency_key);
      assert.deepEqual(seen[2], seen[0]);
      assert.deepEqual(
        hints.map((h) => h.kind),
        ["ocr", "embedding", "ocr"],
      );
      assert.equal(forms.length, 2);
      assert.equal(await forms[0].body.get("file").text(), "sample");
      for (const init of forms) {
        assert.equal(init.redirect, "error");
        assert.equal(init.credentials, "omit");
        assert.equal(new Headers(init.headers).has("authorization"), false);
        assert.deepEqual(
          [...init.body.keys()],
          ["key", "Content-Type", "file"],
        );
      }
      assert.equal((await create({ payload: seen[0] })).upload.url, upload.url);
      assert.equal(forms.length, 2);
    },
  );
}
test("invalid input never launches work and a failed upload identifies the existing job", async (t) => {
  const api = t.mock.fn(async (url, init) => response(JSON.parse(init.body)));
  const client = createClient({ baseUrl, token: "demo", fetch: api });
  const file = new Blob(["test"]);
  await assert.rejects(client.jobs.create({ file, kind: "ocr" }), TypeError);
  await assert.rejects(
    client.jobs.create({ file: new Blob(), kind: "ocr", project_id: id }),
    RangeError,
  );
  assert.equal(api.mock.calls.length, 0);
  const storage = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 403 }),
  );
  await assert.rejects(
    client.jobs.create({ file, kind: "ocr", project_id: id }),
    (e) =>
      e instanceof UploadError && e.job_id === id && e.cause.status === 403,
  );
  assert.equal(storage.mock.calls.length, 1);
  const controller = new AbortController();
  storage.mock.mockImplementation(async (_, { signal }) => {
    controller.abort();
    signal.throwIfAborted();
  });
  await assert.rejects(
    client.jobs.create({
      file,
      kind: "ocr",
      project_id: id,
      signal: controller.signal,
    }),
    (e) =>
      e instanceof UploadError &&
      e.job_id === id &&
      e.cause === controller.signal.reason,
  );
});
