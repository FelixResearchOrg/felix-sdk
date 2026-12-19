import { test } from "node:test";
import assert from "node:assert/strict";
import { Effect } from "effect";
import { Felix, download, progress } from "felix-sdk";
import { createFelix } from "felix-sdk/effect";
import { id } from "../docs/examples.mjs";
import { outputs } from "../docs/outputs.mjs";

const config = {
  baseUrl: "https://api.example.org",
  apiKey: "synthetic",
  projectId: id,
};
const other = "019afc3e-8c4b-7d2a-9f3e-2b6c1d0e4f5c";
for (const native of [false, true]) {
  const name = native ? "Effect" : "TypeScript";
  const run = (value) => (native ? Effect.runPromise(value) : value);
  test(
    name +
      " submits without polling, preserves scope and indexes only on request",
    async (t) => {
      const calls = [],
        uploads = [];
      t.mock.method(globalThis, "fetch", async (input, init) => {
        const url = new URL(input);
        if (url.hostname === "storage.example.org") {
          assert.equal(new Headers(init.headers).has("Authorization"), false);
          uploads.push(await init.body.get("file").text());
          return new Response(null, { status: 204 });
        }
        assert.equal(
          new Headers(init.headers).get("Authorization"),
          "Bearer synthetic",
        );
        const body = init.body
          ? JSON.parse(
              typeof init.body === "string"
                ? init.body
                : new TextDecoder().decode(init.body),
            )
          : null;
        calls.push({ url, body });
        if (url.pathname.endsWith("/hint"))
          return new Response(null, { status: 204 });
        if (url.pathname.endsWith("/access"))
          return Response.json(outputs["api_keys.access"]);
        if (url.pathname.endsWith("/search"))
          return Response.json(outputs["search.search"]);
        if (url.pathname.endsWith("/index"))
          return Response.json({ id: other });
        if (url.pathname.endsWith("/cancel"))
          return Response.json(outputs["jobs.cancel"]);
        assert.equal(url.pathname, "/v1/jobs");
        if (!body) return Response.json(outputs["jobs.list"]);
        const created = outputs["jobs.create"];
        return Response.json({
          ...created,
          job: {
            ...created.job,
            kind: body.kind,
            model: body.model,
            file_name: body.file_name,
            project_id: body.project_id,
          },
        });
      });
      const client = native
        ? await run(createFelix(config))
        : new Felix(config);
      const second = client.project(other);
      assert.deepEqual(
        (await run(client.access())).projects[0].name,
        "Field research",
      );
      assert.equal(await run(second.ocr("LICENSE", { projectId: id })), id);
      assert.equal(await run(client.embed("one", { projectId: other })), id);
      assert.equal(
        await run(client.embed(["a", "b", "a"], { projectId: other })),
        id,
      );
      assert.deepEqual(uploads.slice(1), ["one", "a\nb\na"]);
      assert.match(uploads[0], /License/);
      const submissions = calls.filter((c) => c.body?.model);
      assert.deepEqual(
        submissions.map((c) => c.body.project_id),
        [id, other, other],
      );
      assert.equal(submissions[0].body.file_name, "LICENSE");
      assert.ok(
        !calls.some(
          (c) =>
            c.url.pathname.endsWith("/index") || c.url.pathname.includes(id),
        ),
      );
      assert.equal(
        await run(client.index(id, { idempotencyKey: "stable" })),
        other,
      );
      assert.deepEqual(calls.at(-1).body, { idempotency_key: "stable" });
      await run(client.search("notes", { limit: 3 }));
      assert.deepEqual(calls.at(-1).body, {
        project_id: id,
        limit: 3,
        query: "notes",
      });
      await run(client.jobs.list({ limit: 12 }));
      assert.equal(calls.at(-1).url.searchParams.get("project_id"), id);
      assert.equal(calls.at(-1).url.searchParams.get("limit"), "12");
      await run(client.jobs.cancel(id));
      assert.equal(calls.at(-1).url.pathname, "/v1/jobs/" + id + "/cancel");
    },
  );
  test(
    name +
      " requires a project on each submission before reading files or sending requests",
    async (t) => {
      const fetch = t.mock.method(globalThis, "fetch", async () => {
        throw new Error("Unexpected request");
      });
      // Effect preserves input validation errors as the cause of an UnknownError.
      const missingProject = native
        ? {
            cause: new TypeError(
              "Pass projectId on every OCR or embedding submission",
            ),
          }
        : /projectId/;
      const previous = process.env.FELIX_PROJECT_ID;
      process.env.FELIX_PROJECT_ID = other;
      try {
        for (const settings of [config, { ...config, projectId: undefined }]) {
          const client = native
            ? await run(createFelix(settings))
            : new Felix(settings);
          for (const target of [client, client.project(id)]) {
            for (const options of [
              undefined,
              {},
              { projectId: " " },
              { projectId: null },
            ]) {
              await assert.rejects(
                run(target.ocr("missing.pdf", options)),
                missingProject,
              );
              await assert.rejects(
                run(target.embed("text", options)),
                missingProject,
              );
            }
          }
        }
        assert.equal(fetch.mock.callCount(), 0);
      } finally {
        if (previous === undefined) delete process.env.FELIX_PROJECT_ID;
        else process.env.FELIX_PROJECT_ID = previous;
      }
    },
  );
  test(
    name + " fetches exactly the requested OCR representation",
    async (t) => {
      const files = [];
      t.mock.method(globalThis, "fetch", async (input) => {
        const url = new URL(input);
        if (url.pathname.endsWith("/result")) {
          const ext =
            url.searchParams.get("output") === "markdown" ? "md" : "json";
          return new Response(null, {
            status: 303,
            headers: {
              location: "https://storage.example.org/document." + ext,
              "x-felix-run": "1",
            },
          });
        }
        if (url.hostname === "api.example.org")
          return Response.json(outputs["jobs.get"]);
        files.push(url.pathname);
        return url.pathname.endsWith(".md")
          ? new Response("# Title")
          : Response.json({ pages: [], failed: [] });
      });
      const client = native
        ? await run(createFelix(config))
        : new Felix(config);
      const job = await run(client.jobs.get(id));
      assert.equal(job.status, "completed");
      assert.equal("document" in job, false);
      assert.equal(files.length, 0);
      const json = await run(client.jobs.result(id));
      assert.deepEqual(json.document, { pages: [], failed: [] });
      assert.equal(json.output, "json");
      assert.equal("markdown" in json, false);
      assert.equal(files.length, 1);
      assert.equal(progress(json.job).done, true);
      const md = await run(client.jobs.result(id, { output: "markdown" }));
      assert.equal(md.markdown, "# Title");
      assert.equal("document" in md, false);
      assert.equal(files.length, 2);
      await assert.rejects(
        download(outputs["jobs.list_downloads"][1], 2),
        TypeError,
      );
      assert.equal(files.length, 2);
    },
  );
}
test("environment defaults are optional and explicit settings take precedence", async () => {
  const urls = [];
  const client = new Felix({
    ...config,
    fetch: async (url, init) => {
      urls.push(url.href);
      assert.equal(init.headers.Authorization, "Bearer synthetic");
      return Response.json({ items: [], next_cursor: null });
    },
  });
  await client.jobs.list({ limit: 11 });
  assert.match(urls[0], /^https:\/\/api.example.org\/v1\/jobs/);
});
