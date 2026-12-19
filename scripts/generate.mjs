/** Derive both clients and their wire types from the same public OpenAPI document. */
import { writeFileSync } from "node:fs";
import { format } from "prettier";
import { Schema } from "effect";
import { Api } from "../dist/effect/schemas/api/index.js";
import { ActiveJobStatus } from "../dist/effect/schemas/jobs.js";
import { JobEndedOutcome } from "../dist/effect/schemas/events.js";
import {
  webhookProgressPercents,
  WebhookEvent,
} from "../dist/effect/schemas/webhooks.js";
import { Document, EmbeddingDocument } from "../dist/effect/schemas/results.js";
import { OpenApi } from "effect/http-api";
import { operations } from "./operations.mjs";
const metadata = [];
const spec = OpenApi.fromApi(Api);
writeFileSync("docs/openapi.json", JSON.stringify(spec, null, 2) + "\n");
// Downloads and webhook bodies travel outside the HTTP API responses.
const schemas = { ...spec.components.schemas };
for (const shape of [Document, EmbeddingDocument, WebhookEvent]) {
  Object.assign(schemas, Schema.toJsonSchemaDocument(shape).definitions);
}
const refs = Object.keys(schemas).filter((k) => k.endsWith("Encoded"));
const py = "python/src/felix_sdk/";
const types = [
  '"""Generated from the public API. Wire amounts and timestamps remain strings."""',
  "from __future__ import annotations",
  "from typing import Literal, NotRequired, TypeAlias, TypedDict\n",
];
const ts = ["// Generated from docs/openapi.json. Do not edit."];
const names = new Set();
const json = JSON.stringify;
/** Give anonymous records stable names based on their operation and position. */
function pascal(key) {
  return key
    .split(/[._]/)
    .map((v) => v[0].toUpperCase() + v.slice(1))
    .join("");
}
/** Return TypeScript and Python expressions, declaring a TypedDict for each record. */
function describe(s, name) {
  if (s.$ref) {
    const k = s.$ref.split("/").pop();
    if (!(k in schemas)) throw Error(k);
    return [k, k];
  }
  if (s.enum)
    return [
      s.enum.map((v) => json(v)).join("|"),
      "Literal[" +
        s.enum
          .map((v) =>
            typeof v === "boolean" ? (v ? "True" : "False") : json(v),
          )
          .join(", ") +
        "]",
    ];
  if (s.anyOf) {
    const variants = s.anyOf.map((v, i) =>
      describe(v, name + "Variant" + (i + 1)),
    );
    return [0, 1].map((i) => variants.map((v) => v[i]).join(" | "));
  }
  if (s.type === "array") {
    const [a, b] = describe(s.items, name + "Item");
    return ["Array<" + a + ">", "list[" + b + "]"];
  }
  if (s.type === "object") {
    if (s.additionalProperties && typeof s.additionalProperties === "object") {
      const [a, b] = describe(s.additionalProperties, name + "Value");
      return ["Record<string," + a + ">", "dict[str," + b + "]"];
    }
    if (names.has(name)) throw Error("Duplicate type " + name);
    names.add(name);
    let bodyType;
    const fields = [],
      lines = ["class " + name + "(TypedDict):"];
    for (const [k, v] of Object.entries(s.properties ?? {})) {
      const [a, b] = describe(v, name + pascal(k)),
        required = s.required?.includes(k);
      fields.push(k + (required ? "" : "?") + ": " + a);
      lines.push("    " + k + ": " + (required ? b : "NotRequired[" + b + "]"));
    }
    if (!fields.length) lines.push("    pass");
    types.push(lines.join("\n"));
    return ["{" + fields.join(";") + "}", name];
  }
  const scalar = {
    string: ["string", "str"],
    boolean: ["boolean", "bool"],
    integer: ["number", "int"],
    number: ["number", "float"],
    null: ["null", "None"],
  }[s.type];
  if (!Object.keys(s).length) return ["unknown", "object"];
  if (!scalar) throw Error(name + " " + json(s));
  return scalar;
}
for (const [key, s] of Object.entries(schemas)) {
  const [a, b] = describe(s, key);
  ts.push("export type " + key + " = " + a);
  if (key !== b) types.push(key + ": TypeAlias = " + b);
}
types.push("Problem: TypeAlias = " + refs.join(" | "));
ts.push("export type Problem = " + refs.join("|"));
// Track the same allowed values in runtime checks and generated client types.
for (const [name, values] of Object.entries({
  activeStatuses: ActiveJobStatus.literals,
  endedOutcomes: JobEndedOutcome.literals,
  progressPercents: webhookProgressPercents,
})) {
  ts.push("export const " + name + "=" + json(values) + " as const");
  types.push(
    name.replace(/[A-Z]/g, (c) => "_" + c).toUpperCase() +
      " = (" +
      values.map((jsonValue) => json(jsonValue)).join(", ") +
      ")",
  );
}
const groups = {},
  routes = [],
  paged = [];
/** Convert named path or query parameters into one typed record. */
function parameters(ps, where) {
  const list = ps.filter((p) => p.in === where);
  if (!list.length) return;
  return {
    type: "object",
    properties: Object.fromEntries(list.map((p) => [p.name, p.schema])),
    required: list.filter((p) => p.required).map((p) => p.name),
  };
}
for (const [path, verbs] of Object.entries(spec.paths))
  for (const [verb, op] of Object.entries(verbs)) {
    const [group, method] = op.operationId.split("."),
      name = pascal(op.operationId);
    let bodyType;
    const fields = [],
      args = [],
      pyArgs = [],
      required = [];
    for (const [key, s] of Object.entries({
      params: parameters(op.parameters, "path"),
      query: parameters(op.parameters, "query"),
      payload: op.requestBody?.content["application/json"].schema,
    })) {
      if (!s) continue;
      const [a, b] = describe(s, name + pascal(key)),
        optional = key === "query" && !s.required.length;
      if (key === "payload") bodyType = b;
      fields.push(key + (optional ? "?" : "") + ":" + a);
      args.push(key + ": t." + b + (optional ? " | None = None" : ""));
      pyArgs.push(key + "=" + key);
      if (!optional) required.push(key);
    }
    const ok = Object.entries(op.responses).find(([status]) =>
      status.startsWith("2"),
    )[1];
    let [a, b] = ok.content
      ? describe(ok.content["application/json"].schema, name + "Response")
      : ["void", "None"];
    // Typed response headers distinguish pending jobs from file redirects.
    if (op.responses[303]) {
      const fields = Object.fromEntries(
        [202, 303].map((status) => [
          status,
          Object.keys(op.responses[status].headers),
        ]),
      );
      /** Render required response header names exactly as declared in the contract. */
      const headers = (status) =>
        fields[status].map((field) => json(field) + ":string").join(";");
      ts.push(
        "export type " +
          name +
          "Response = {body:" +
          a +
          ";headers:{" +
          headers(202) +
          "}} | {body:undefined;headers:{" +
          headers(303) +
          "}}",
      );
      types.push(
        "class " +
          name +
          "Response(TypedDict):\n    body: " +
          b +
          " | None\n    headers: dict[str, str]",
      );
      a = b = name + "Response";
      pyArgs.push("response_headers=" + json(fields));
      ts.push("export const resultHeaders = " + json(fields) + " as const");
    }
    const arg =
      "options" +
      (required.length ? "" : "?") +
      ":{" +
      [...fields, "signal?: AbortSignal"].join(";") +
      "}";
    const line = verb.toUpperCase() + " " + path;
    const pyCall =
      "self._transport.request(" +
      [json(verb.toUpperCase()), json(path), ...pyArgs].join(", ") +
      ")";
    const returnType = b
      .replaceAll("list[", "builtins.list[")
      .replace(/\b[A-Z]\w*/g, (k) => (k === "None" ? k : "t." + k));
    let iterator = "";
    if (op.parameters.some((p) => p.name === "cursor")) {
      const each = method.replace(/^list/, "iterate");
      paged.push([group, method, each]);
      const item = ok.content[
        "application/json"
      ].schema.properties.items.items.$ref
        .split("/")
        .pop();
      const filters = op.parameters.filter((p) => p.name !== "limit");
      const params = filters.map(
        (p) =>
          p.name +
          ": " +
          describe(p.schema, name + pascal(p.name))[1] +
          " | None = None",
      );

      iterator = `

    def ${each}(self, *, limit: int = 50, ${params.join(", ")}) -> Iterator[t.${item}]:
        """Yield items lazily, preserving filters across pages."""
        return self._transport.items(${json(path)}, limit, ${filters.map(({ name: k }) => k + "=" + k).join(", ")})`;
    }
    (groups[group] ??= []).push({
      ts:
        "/** " + line + " */\n" + method + "(" + arg + "): Promise<" + a + ">",
      py:
        "    def " +
        (group === "jobs" && (method === "create" || method === "get")
          ? "_" + method
          : method) +
        "(self" +
        (args.length ? ", *, " + args.join(", ") : "") +
        ") -> " +
        returnType +
        ':\n        """' +
        line +
        '"""\n        ' +
        (b === "None"
          ? pyCall
          : "return cast(" + returnType + ", " + pyCall + ")") +
        iterator,
    });
    metadata.push({ group, method, op, line, returnType, bodyType });
    routes.push([group, method, verb.toUpperCase(), path]);
  }
const classes = [
  '"""Generated public operations. Transport lives in _http.py."""',
  "from __future__ import annotations",
  "import builtins\nfrom collections.abc import Iterator\nfrom typing import Literal, Unpack, cast",
  "from . import types as t\nfrom ._http import Transport\nfrom ._results import JobReads\nfrom ._submission import JobSubmission\n",
  'class _Group:\n    """Operations sharing the client transport."""\n    def __init__(self, transport: Transport) -> None:\n        self._transport = transport',
];
ts.push("export type Client={");
for (const [group, ops] of Object.entries(groups)) {
  ts.push(group + ":{" + ops.map((o) => o.ts).join(";\n") + "};");
  classes.push(
    "class " +
      pascal(group) +
      (group === "jobs"
        ? "(_Group, JobSubmission, JobReads):\n"
        : "(_Group):\n") +
      ops.map((o) => o.py).join("\n\n"),
  );
}
classes.push(
  'class Client:\n    """Create a typed client bound to one HTTPS origin."""\n    def __init__(self, *, base_url: str, token: str, timeout: float = 30, realtime_url: str | None = None) -> None:\n        transport = Transport(base_url, token, timeout)\n' +
    Object.keys(groups)
      .map((k) => "        self." + k + " = " + pascal(k) + "(transport)")
      .join("\n") +
    "\n        self.jobs._ticket = self.realtime.create_ticket\n        self.jobs._realtime_url = realtime_url",
);
classes.push(...(await operations(spec, metadata)));
ts.push(
  "}",
  "export const routes=" + json(routes) + " as const",
  "export const paged=" + json(paged) + " as const",
);
writeFileSync(
  "src/generated.ts",
  await format(ts.join("\n"), { parser: "typescript" }),
);
for (const [file, lines] of [
  ["client", classes],
  ["types", types],
])
  writeFileSync(py + file + ".py", lines.join("\n\n") + "\n");
console.log(routes.length + " operations generated");
