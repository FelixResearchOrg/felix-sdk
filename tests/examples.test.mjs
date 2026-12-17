import { test } from "node:test";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { example, quickstart } from "../docs/examples.mjs";

const spec = JSON.parse(readFileSync("docs/openapi.json", "utf8"));
const ops = Object.entries(spec.paths).flatMap(([path, verbs]) =>
  Object.entries(verbs).map(([verb, op]) => ({
    ...op,
    verb: verb.toUpperCase(),
    path,
  })),
);
const start = quickstart(ops);

/** Assemble full example programs for offline checking, without making requests. */
function calls(lang) {
  return ops.map((op) => example(op, lang)).join("\n");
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
for stmt in tree.body:
    if not isinstance(stmt,ast.Expr) or not isinstance(stmt.value,ast.Call): continue
    call=stmt.value
    path=ast.unparse(call.func).split(".")
    if path[0]!="client": continue
    method=client
    for field in path[1:]: method=getattr(method,field)
    inspect.signature(method).bind(*(ast.literal_eval(arg) for arg in call.args),**{kw.arg:ast.literal_eval(kw.value) for kw in call.keywords})
`;
  execFileSync("python3", ["-c", program], {
    input: start.python + "\n" + calls("python"),
    env: { ...process.env, PYTHONPATH: "python/src" },
  });
  execFileSync("sh", ["-n"], { input: calls("curl") });
});
