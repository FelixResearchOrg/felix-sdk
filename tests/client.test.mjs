import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { OpenApi } from "effect/http-api";
import { Api } from "felix-sdk/effect";
import { createClient, FelixError } from "felix-sdk";
import { descriptions, example, id, inputs } from "../docs/examples.mjs";
const spec = JSON.parse(readFileSync("docs/openapi.json", "utf8"));
const baseUrl = "https://api.example.org";
test("published examples and methods match the Effect contract", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(OpenApi.fromApi(Api))), spec);
  const client = createClient({ baseUrl, token: "test" });
  for (const [path, methods] of Object.entries(spec.paths))
    for (const [verb, op] of Object.entries(methods)) {
      const [group, name] = op.operationId.split(".");
      assert.equal(typeof client[group][name], "function");
      assert.ok(descriptions[op.operationId]);
      assert.equal(!!inputs[op.operationId], !!op.requestBody);
      assert.match(example({ ...op, path, verb }, "python"), /^client\./);
    }
});
test("wire encoding, 204 and typed failures without retries", async () => {
  const calls = [];
  const client = createClient({
    baseUrl,
    token: "test",
    fetch: async (url, opts) => {
      calls.push({ url: url.href, ...opts });
      if (calls.length === 1) return new Response(null, { status: 204 });
      return Response.json({ code: "wrong_job_status" }, { status: 409 });
    },
  });
  assert.equal(
    await client.jobs.hint({ payload: { kind: "ocr", project_id: id } }),
    undefined,
  );
  assert.deepEqual(JSON.parse(calls[0].body), { kind: "ocr", project_id: id });
  assert.equal(calls[0].redirect, "error");
  await assert.rejects(
    client.jobs.retry({ params: { job_id: id } }),
    (e) =>
      e instanceof FelixError &&
      e.status === 409 &&
      e.problem.code === "wrong_job_status",
  );
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url, baseUrl + "/v1/jobs/" + id + "/retry");
});
