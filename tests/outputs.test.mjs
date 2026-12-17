import assert from "node:assert/strict";
import { test } from "node:test";
import { Schema } from "effect";
import { Api, RealtimeMessage } from "felix-sdk/effect";
import { outputs, subscribed } from "../docs/outputs.mjs";

test("reference outputs decode with each endpoint's public success schema", () => {
  const expected = new Set();
  for (const [group, api] of Object.entries(Api.groups)) {
    for (const [name, endpoint] of Object.entries(api.endpoints)) {
      const key = group + "." + name;
      if (!endpoint.success.size) continue;
      expected.add(key);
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
