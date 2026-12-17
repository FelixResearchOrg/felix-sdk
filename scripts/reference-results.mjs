import { execFileSync } from "node:child_process";
import { inspect } from "node:util";
import { Schema } from "effect";
import { Api } from "felix-sdk/effect";
import { outputs } from "../docs/outputs.mjs";

/** Match the Node console's native value notation without truncating nested fields. */
function display(value) {
  return inspect(value, {
    depth: null,
    colors: false,
    compact: false,
    maxArrayLength: null,
    maxStringLength: null,
  });
}

/** Submissions return an ID after upload or admission. Other results retain their native shape. */
function nativeResult(key, value) {
  if (key === "jobs.create") return value.job.id;
  if (key === "jobs.index") return value.id;
  return value;
}

/** Render each native Python result with the standard library. */
function pythonResults() {
  const program = `
import json, pprint, sys
values = json.load(sys.stdin)
json.dump({key: pprint.pformat(value, width=56, sort_dicts=False)
           for key, value in values.items()}, sys.stdout)
`;
  return JSON.parse(
    execFileSync("python3", ["-I", "-c", program], {
      input: JSON.stringify(
        Object.fromEntries(
          Object.entries(outputs).map(([key, value]) => [
            key,
            nativeResult(key, value),
          ]),
        ),
      ),
      encoding: "utf8",
    }),
  );
}

/** Use the public success schemas so native timestamps and credit amounts follow the SDK. */
export function referenceResults() {
  const python = pythonResults();
  const results = {};
  for (const [group, api] of Object.entries(Api.groups)) {
    for (const [name, endpoint] of Object.entries(api.endpoints)) {
      const key = group + "." + name;
      const [success] = endpoint.success;
      const wire = outputs[key];
      if (Boolean(success) !== Object.hasOwn(outputs, key))
        throw Error("Missing or unexpected example response for " + key);
      const decoded = success
        ? Schema.decodeUnknownSync(success)(wire, { onExcessProperty: "error" })
        : undefined;
      results[key] = {
        typescript: display(nativeResult(key, wire)),
        python: python[key] ?? "None",
        effect: display(nativeResult(key, decoded)),
        curl: JSON.stringify(wire, null, 2) ?? null,
      };
    }
  }
  return results;
}
