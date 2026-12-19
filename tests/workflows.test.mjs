import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { Effect, Stream } from "effect";
import { FetchHttpClient } from "effect/http";
import {
  createClient,
  verifyWebhook,
  WebhookError,
  SubmissionError,
  ResultError,
} from "felix-sdk";
import * as native from "felix-sdk/effect";
import { id } from "../docs/examples.mjs";

const options = {
  token: "demo",
  baseUrl: "https://api.example.org",
  realtimeUrl: "wss://ws.example.org",
};
const storage = "https://files.example.org/";
const now = "2026-01-01T00:00:00Z";
const job = {
  id,
  project_id: id,
  kind: "embedding",
  model: "felix-embed-1",
  file_name: "texts.txt",
  status: "completed_with_errors",
  status_reason: null,
  status_page: null,
  run: 2,
  file_bytes: 7,
  media_type: null,
  pages: null,
  part_count: 3,
  parts_done: 3,
  run_started_at: null,
  searchable_run: null,
  source_job_id: null,
  created_by: id,
  api_key_id: null,
  created_at: now,
  ended_at: now,
  delete_after: null,
};
/** Build a tiny NumPy v1 matrix including an unavailable middle row. */
function npy() {
  const data = Buffer.alloc(152);
  data.set([147, 78, 85, 77, 80, 89, 1, 0, 118, 0]);
  data.write(
    "{'descr': '<f4', 'fortran_order': False, 'shape': (3, 2), }".padEnd(117) +
      "\n",
    10,
  );
  [1, 2, NaN, NaN, 3, 4].forEach((x, i) => data.writeFloatLE(x, 128 + i * 4));
  return data;
}
test("custom Effect clients inspect signed redirects before contacting storage", async (t) => {
  const send = t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(init.redirect, "manual");
    return new Response(null, {
      status: 303,
      headers: { location: storage + "vectors", "x-felix-run": "2" },
    });
  });
  const client = await Effect.runPromise(
    native
      .makeClient({ baseUrl: options.baseUrl })
      .pipe(Effect.provide(FetchHttpClient.layer)),
  );
  const reply = await Effect.runPromise(
    client.jobs.get_result({
      params: { job_id: id },
      query: { output: "vectors" },
    }),
  );
  assert.equal(reply.headers.location, storage + "vectors");
  assert.equal(send.mock.callCount(), 1);
});
for (const effect of [false, true]) {
  const mode = effect ? "Effect" : "Promise";
  const run = (v) => (effect ? Effect.runPromise(v) : v);
  test(
    mode +
      " preserves terminal status and progress without requesting unavailable files",
    async (t) => {
      for (const [kind, status, outcome] of [
        ["indexing", "completed", "complete"],
        ["ocr", "cancelled", "unsuccessful"],
      ]) {
        const current = {
          ...job,
          kind,
          status,
          model: kind === "ocr" ? "felix-ocr-1" : "felix-embed-1",
        };
        const send = t.mock.method(globalThis, "fetch", async (input) => {
          assert.equal(new URL(input).pathname, "/v1/jobs/" + id);
          return Response.json(current);
        });
        const client = effect
          ? await run(native.createClient(options))
          : createClient(options);
        const updates = [];
        const result = await run(
          client.jobs.result(id, {
            onProgress: (value) => updates.push(value),
          }),
        );
        assert.equal(result.outcome, outcome);
        assert.equal(result.job.status, status);
        assert.deepEqual(updates, [result.job]);
        assert.equal(send.mock.callCount(), 1);
        send.mock.restore();
      }
    },
  );
  test(
    mode +
      " reads 202 progress and preserves Retry-After without following a redirect",
    async (t) => {
      t.mock.method(globalThis, "fetch", async (url, init) => {
        assert.equal(new URL(url).pathname, "/v1/jobs/" + id + "/result");
        assert.equal(init.redirect, "manual");
        return Response.json(
          { ...job, status: "running", ended_at: null },
          { status: 202, headers: { "retry-after": "2" } },
        );
      });
      const client = effect
        ? await run(native.createClient(options))
        : createClient(options);
      const response = await run(
        client.jobs.get_result({ params: { job_id: id }, query: {} }),
      );
      assert.equal(response.body.status, "running");
      assert.equal(response.headers["retry-after"], "2");
    },
  );
  test(
    mode +
      " reads partial vectors without shifting rows and refreshes expired links once",
    async (t) => {
      let lists = 0;
      t.mock.method(globalThis, "fetch", async (url, init) => {
        const path = new URL(url).pathname;
        if (String(url).startsWith(storage)) {
          assert.equal(init.credentials, "omit");
          assert.equal(init.redirect, "error");
          assert.equal(new Headers(init.headers).has("authorization"), false);
          if (lists <= 2) return new Response(null, { status: 403 });
          return path === "/vectors"
            ? new Response(npy())
            : Response.json({
                model: job.model,
                line_count: 3,
                dimensions: 2,
                missing: [
                  { first_line: 2, line_count: 1, reason: "model_failed" },
                ],
              });
        }
        assert.equal(
          new Headers(init.headers).get("authorization"),
          "Bearer demo",
        );
        if (path.endsWith("/result")) {
          assert.equal(init.redirect, "manual");
          lists++;
          const file = new URL(url).searchParams.get("output");
          assert.ok(file === "json" || file === "vectors");
          return new Response(null, {
            status: 303,
            headers: { location: storage + file, "x-felix-run": "2" },
          });
        }
        return Response.json(job);
      });
      const client = effect
        ? await run(native.createClient(options))
        : createClient(options);
      assert.equal((await run(client.jobs.get(id))).run, 2);
      const result = await run(client.jobs.result(id));
      assert.equal(lists, 4);
      assert.equal(result.outcome, "partial");
      assert.equal(result.summary.missing[0].first_line, 2);
      assert.ok(Number.isNaN(result.vectors[1][0]));
      assert.deepEqual([...result.vectors[2]], [3, 4]);
    },
  );
  test(mode + " lazily reads scoped pages", async (t) => {
    let calls = 0;
    t.mock.method(globalThis, "fetch", async (url) => {
      const q = new URL(url).searchParams;
      assert.equal(q.get("project_id"), id);
      assert.equal(q.get("limit"), "1");
      assert.equal(q.get("cursor"), calls ? "next" : null);
      calls++;
      return Response.json({
        items: [job],
        next_cursor: calls === 1 ? "next" : null,
      });
    });
    const client = effect
      ? await run(native.createClient(options))
      : createClient(options);
    const rows = client.jobs.iterate({ limit: 1, project_id: id });
    assert.equal(calls, 0);
    const all = effect
      ? await run(Stream.runCollect(rows))
      : await Array.fromAsync(rows);
    assert.equal(all.length, 2);
    assert.equal(calls, 2);
  });
  test(
    mode + " submits texts in order, preserving duplicates and spaces",
    async (t) => {
      let bytes;
      t.mock.method(globalThis, "fetch", async (url, init) => {
        if (String(url) === storage) {
          bytes = await init.body.get("file").text();
          return new Response(null, { status: 204 });
        }
        if (String(url).endsWith("/hint"))
          return new Response(null, { status: 204 });
        assert.ok(!("texts" in JSON.parse(init.body)));
        return Response.json({
          job: { ...job, status: "awaiting_upload" },
          upload: { url: storage, fields: {}, expires_at: now, max_bytes: 100 },
        });
      });
      const client = effect
        ? await run(native.createClient(options))
        : createClient(options);
      await run(
        client.jobs.create({
          kind: "embedding",
          project_id: id,
          texts: ["é", " Next ", "é"],
        }),
      );
      assert.equal(bytes, "é\n Next \né");
    },
  );
}
test("a stale run cannot supply files and unsuccessful jobs do not sign anything", async (t) => {
  const fetch = t.mock.fn(async (url) =>
    new URL(url).pathname.endsWith("/result")
      ? new Response(null, {
          status: 303,
          headers: { location: storage, "x-felix-run": "1" },
        })
      : Response.json(job),
  );
  const client = createClient({ ...options, fetch });
  const storageFetch = t.mock.method(globalThis, "fetch", async () => {
    throw Error();
  });
  await assert.rejects(
    client.jobs.result(id),
    (e) => e instanceof ResultError && e.run === 2,
  );
  assert.equal(storageFetch.mock.calls.length, 0);
  fetch.mock.mockImplementation(async () =>
    Response.json({ ...job, status: "refused" }),
  );
  assert.equal((await client.jobs.result(id)).outcome, "unsuccessful");
  assert.equal(fetch.mock.calls.length, 4);
});
test("invalid input never starts a job and ambiguous creates retain the generated key", async (t) => {
  const fetch = t.mock.fn(async () => {
    throw new TypeError("offline");
  });
  const client = createClient({ ...options, fetch });
  const args = { project_id: id, kind: "embedding" };
  for (const texts of [[], ["a\nb"], [" "], ["a", null]])
    await assert.rejects(client.jobs.create({ ...args, texts }));
  assert.equal(fetch.mock.calls.length, 0);
  await assert.rejects(
    client.jobs.create({ ...args, texts: ["a"] }),
    (e) =>
      e instanceof SubmissionError &&
      e.stage === "create" &&
      e.idempotency_key ===
        JSON.parse(fetch.mock.calls.at(-1).arguments[1].body).idempotency_key,
  );
});
test("verify the raw signed body with a rotating secret and enforce freshness", async () => {
  const key = Buffer.alloc(32, 1),
    secret = "whsec_" + key.toString("base64");
  const event = {
    type: "job.progress",
    timestamp: now,
    data: { job_id: id, percent: 25 },
  };
  const body = Buffer.from(JSON.stringify(event) + "\n");
  /** Sign a delivery with one matching and one unrelated signature. */
  function headers(seconds) {
    const sig = createHmac("sha256", key)
      .update("event." + seconds + ".")
      .update(body)
      .digest("base64");
    return {
      "Webhook-Id": "event",
      "Webhook-Timestamp": String(seconds),
      "Webhook-Signature": "v1,bad v1," + sig,
    };
  }
  const seconds = Math.floor(Date.now() / 1000);
  assert.deepEqual(await verifyWebhook(body, headers(seconds), secret), {
    id: "event",
    event,
  });
  assert.equal(
    (
      await Effect.runPromise(
        native.verifyWebhook(body, headers(seconds), secret),
      )
    ).id,
    "event",
  );
  await assert.rejects(
    verifyWebhook(body.subarray(0, -1), headers(seconds), secret),
    WebhookError,
  );
  await assert.rejects(
    verifyWebhook(body, headers(seconds - 305), secret),
    WebhookError,
  );
});

test("subscription refreshes across a dropped connection and ignores stale progress", async (t) => {
  let stage = 0,
    reads = 0,
    closes = 0;
  const original = globalThis.WebSocket;
  t.after(() => {
    globalThis.WebSocket = original;
  });
  /** The first session drops after progress. The second finds a completed run. */
  globalThis.WebSocket = class {
    constructor(url) {
      assert.equal(url.searchParams.get("ticket"), "ticket" + stage);
      queueMicrotask(() => this.onopen());
    }
    /** Acknowledge the job subscription. */
    send(data) {
      assert.deepEqual(JSON.parse(data), {
        channel: "jobs",
        action: "subscribe",
        job_id: id,
      });
      this.emit("subscribed");
      if (stage === 1)
        setImmediate(() => {
          this.emit("job.progress", { parts_done: 2, run: 2, part_count: 3 });
          this.emit("job.progress", { parts_done: 1, run: 2, part_count: 3 });
          this.onclose();
        });
    }
    /** Supply a typed server message. */
    emit(type, fields) {
      this.onmessage({
        data: JSON.stringify({ channel: "jobs", job_id: id, type, ...fields }),
      });
    }
    /** Count per-session cleanup. */
    close() {
      closes++;
    }
  };
  const client = createClient({
    ...options,
    fetch: async (url) =>
      String(url).endsWith("/tickets")
        ? Response.json({ ticket: "ticket" + ++stage })
        : Response.json(
            ++reads === 1 ? { ...job, status: "running", parts_done: 0 } : job,
          ),
  });
  const rows = await Array.fromAsync(client.jobs.watch(id));
  assert.deepEqual(
    rows.map((x) => x.parts_done),
    [0, 2, 3],
  );
  assert.equal(reads, 2);
  assert.equal(closes, 2);
});
test("a stopped wait doesn't retry processing or fetch files", async (t) => {
  const controller = new AbortController();
  const fetch = t.mock.fn(async () =>
    Response.json({ ...job, status: "queued" }),
  );
  const client = createClient({ ...options, fetch });
  await assert.rejects(
    client.jobs.result(id, {
      signal: controller.signal,
      onProgress: () => controller.abort(),
    }),
    (e) => e.name === "AbortError",
  );
  assert.equal(fetch.mock.calls.length, 1);
});
