import assert from "node:assert/strict";
import { test } from "node:test";
import { Schema } from "effect";
import { HttpApiSchema } from "effect/http-api";
import { Api, RealtimeMessage, ReadyResult } from "felix-sdk/effect";
import { outputs, subscribed } from "../docs/outputs.mjs";

test("reference outputs decode with each endpoint's public success schema", () => {
  const expected = new Set();
  for (const [group, api] of Object.entries(Api.groups)) {
    for (const [name, endpoint] of Object.entries(api.endpoints)) {
      const key = group + "." + name;
      if (!endpoint.success.size) continue;
      expected.add(key);
      if (key === "jobs.get_result") {
        assert.deepEqual(
          [...endpoint.success].map((s) =>
            HttpApiSchema.getStatusSuccessSchema(s),
          ),
          [202, 303],
        );
        Schema.decodeUnknownSync(ReadyResult.headers)(outputs[key].headers);
        Schema.decodeUnknownSync(ReadyResult.schema)(outputs[key].body);
        continue;
      }
      const [success] = endpoint.success;
      assert.doesNotThrow(
        () =>
          Schema.decodeUnknownSync(success)(outputs[key], {
            onExcessProperty: "error",
          }),
        key,
      );
    }
  }
  assert.deepEqual(new Set(Object.keys(outputs)), expected);
  Schema.decodeUnknownSync(RealtimeMessage)(subscribed, {
    onExcessProperty: "error",
  });
});
