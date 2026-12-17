import assert from "node:assert/strict";
import * as sdk from "felix-sdk";
import { Felix } from "felix-sdk";
import { Effect, Schema } from "effect";
import * as effectSdk from "felix-sdk/effect";
import { createFelix } from "felix-sdk/effect";
import { sdkMethods } from "../docs/sdk.mjs";
import { test } from "node:test";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { example, quickstart, sdkNames } from "../docs/examples.mjs";

const spec = JSON.parse(readFileSync("docs/openapi.json", "utf8"));
const ops = Object.entries(spec.paths).flatMap(([path, verbs]) =>
  Object.entries(verbs).map(([verb, op]) => ({
    ...op,
    verb: verb.toUpperCase(),
    path,
  })),
);
const start = quickstart(ops);
const methods = sdkMethods();

/** Compile each independent fragment with the same variables as a caller's application. */
function sdkProgram(language, code) {
  const native = language === "effect";
  const imports = code.match(/^import .*$/gm) ?? [];
  const body = code.replace(/^import .*$/gm, "");
  return `
${imports.join("\n")}
import { Effect as Fx } from "effect"
import { FetchHttpClient } from "effect/http"
import { Felix as PromiseClient } from "felix-sdk"
import { createFelix as effectClient } from "felix-sdk/effect"
declare const projectId: string, jobId: string, baseUrl: string, token: string, secret: string
declare const headers: Headers, body: Uint8Array, file: Blob
declare const form: import("felix-sdk").UploadForm
declare const authenticatedHttpLayer: typeof FetchHttpClient.layer
${native ? "Fx.gen(function*() {" : "{"}
${body.includes("const client =") ? "" : native ? "const client = yield* effectClient()" : "const client = new PromiseClient()"}
${body}
${native ? "})" : "}"}
`;
}

/** Enumerate both prototype methods and the generated operation groups without invoking them. */
function publicMethods(client) {
  const names = [];
  for (const name of new Set([
    ...Object.keys(client),
    ...(client instanceof Felix
      ? Object.getOwnPropertyNames(Felix.prototype)
      : []),
  ])) {
    if (name === "constructor" || name === "raw") continue;
    if (typeof client[name] === "function") names.push("client." + name);
    else
      for (const method of Object.keys(client[name]))
        names.push("client." + name + "." + method);
  }
  return names;
}

test("every public client method has a reference or a documented HTTP operation", async () => {
  const settings = { apiKey: "synthetic" };
  const names = new Set(methods.flatMap((method) => method.names));
  for (const op of ops) {
    for (const name of sdkNames(op.operationId)) names.add(name);
  }
  for (const client of [
    new Felix(settings),
    await Effect.runPromise(createFelix(settings)),
  ]) {
    for (const name of publicMethods(client)) assert.ok(names.has(name), name);
    for (const name of publicMethods(client.raw)) {
      const raw = name.replace("client.", "client.raw.");
      assert.ok(names.has(raw), raw);
    }
  }
  for (const [key, value] of Object.entries(sdk)) {
    if (typeof value === "function" && !(value.prototype instanceof Error))
      assert.ok(names.has(key), key);
  }
  for (const [key, value] of Object.entries(effectSdk)) {
    if (
      typeof value !== "function" ||
      Schema.isSchema(value) ||
      value.prototype instanceof Error
    )
      continue;
    if (key === "Api" || key.endsWith("Group")) continue;
    assert.ok(names.has(key), key);
  }
  const program = `
import inspect, json, sys
import felix_sdk
data = json.load(sys.stdin)
names = set(data["names"])
client = felix_sdk.Felix(api_key="synthetic")
for name, group in inspect.getmembers(client):
    if name.startswith("_") or name == "raw": continue
    if callable(group):
        assert "client." + name in names, name
    else:
        for key, value in inspect.getmembers(group, callable):
            if not key.startswith("_"):
                assert "client." + name + "." + key in names, (name, key)
for group, api in vars(client.raw).items():
    if group.startswith("_"): continue
    for key, value in inspect.getmembers(api, callable):
        if not key.startswith("_"):
            assert "client.raw." + group + "." + key in names, (group,key)
for key in felix_sdk.__all__:
    if inspect.isfunction(getattr(felix_sdk, key)):
        assert key in names, key
`;
  execFileSync("python3", ["-c", program], {
    input: JSON.stringify({ names: [...names] }),
    env: { ...process.env, PYTHONPATH: "python/src" },
  });
});

/** Assemble full example programs for offline checking, without making requests. */
function calls(lang) {
  const examples = ops.map((op) => example(op, lang)).join("\n");
  if (lang !== "typescript" && lang !== "effect") return examples;
  return (
    examples +
    `
// @ts-expect-error a project is required even on a scoped client
client.project("read-filter").ocr("notes.pdf")
// @ts-expect-error submission options must contain a project ID
client.ocr("notes.pdf", { pages: "1" })
// @ts-expect-error the project cannot be omitted for embedding
client.embed("text")
// @ts-expect-error submission options must contain a project ID
client.embed("text", {})
`
  );
}

test("both TypeScript clients accept every published call and quickstart", () => {
  const dir = mkdtempSync("dist/check-");
  try {
    const files = {
      "promise.mts": start.typescript + "\n" + calls("typescript"),
      "effect.mts":
        start.effect +
        "\nEffect.gen(function*(){const client=yield* createFelix()\n" +
        calls("effect") +
        "\n})",
    };
    for (const method of methods) {
      for (const [i, ex] of method.examples.entries()) {
        for (const lang of ["typescript", "effect"]) {
          if (ex.code[lang])
            files[method.id + "-" + i + "-" + lang + ".mts"] = sdkProgram(
              lang,
              ex.code[lang],
            );
        }
      }
    }
    for (const [name, code] of Object.entries(files))
      writeFileSync(join(dir, name), code);
    execFileSync(
      process.execPath,
      [
        "node_modules/typescript/bin/tsc",
        "--ignoreConfig",
        "--strict",
        "--noEmit",
        "--skipLibCheck",
        "--target",
        "es2024",
        "--module",
        "nodenext",
        ...Object.keys(files).map((name) => join(dir, name)),
      ],
      { stdio: "inherit" },
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("Python examples bind to the SDK and curl commands parse without executing them", () => {
  const program = `
import ast, inspect, sys
from felix_sdk import Felix
client = Felix(api_key="synthetic",base_url="https://api.example.org")
tree=ast.parse(sys.stdin.read())
import felix_sdk
for call in ast.walk(tree):
    if not isinstance(call, ast.Call): continue
    path = ast.unparse(call.func).split(".")
    if path[0] in ("client","scoped","raw"):
        method = client.raw if path[0] == "raw" else client
        for part in path[1:]: method = getattr(method, part)
    elif path[0] in felix_sdk.__all__:
        method = getattr(felix_sdk, path[0])
    else: continue
    inspect.signature(method).bind(*[None for _ in call.args], **{kw.arg:None for kw in call.keywords})
`;
  execFileSync("python3", ["-c", program], {
    input: [
      start.python,
      calls("python"),
      ...methods.flatMap((m) => m.examples.map((e) => e.code.python)),
    ].join("\n"),
    env: { ...process.env, PYTHONPATH: "python/src" },
  });
  execFileSync("sh", ["-n"], { input: calls("curl") });
});
