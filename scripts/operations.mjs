import { writeFileSync } from "node:fs";
import { format } from "prettier";

/** Convert an API identifier to a TypeScript method or option name. */
const camel = (name) => name.replace(/_([a-z])/g, (_, c) => c.toUpperCase());

/** Expose ordinary ID arguments, flat writes, and typed filters without leaking transport envelopes. */
export async function operations(spec, metadata) {
  const groups = new Map();
  const python = [];
  for (const { group, method, op, line, returnType, bodyType } of metadata) {
    if (
      [
        "api_keys.access",
        "jobs.index",
        "jobs.hint",
        "jobs.get_result",
        "jobs.create",
        "search.search",
      ].includes(op.operationId)
    )
      continue;
    const methods = groups.get(group) ?? [];
    groups.set(group, methods);
    const path = op.parameters
      .filter((p) => p.in === "path")
      .map((p) => p.name);
    const filters = op.parameters.filter((p) => p.in === "query");
    const schema = op.requestBody?.content["application/json"].schema;
    const props = schema?.$ref
      ? spec.components.schemas[schema.$ref.split("/").pop()].properties
      : schema?.properties;
    const tsArgs = path.map((k) => camel(k) + ":string");
    const pyArgs = path.map((k) => k + ": str");
    const wire = [],
      pyWire = [];
    if (path.length) {
      wire.push(
        "params:{" + path.map((k) => k + ":" + camel(k)).join(",") + "}",
      );
      pyWire.push(
        "params={" +
          path.map((k) => JSON.stringify(k) + ":" + k).join(", ") +
          "}",
      );
    }
    if (props) {
      const type =
        "Parameters<typeof api." + op.operationId + '>[0]["payload"]';
      tsArgs.push("input: Input<" + type + ">");
      wire.push("payload: encode(input) as " + type);
      pyArgs.push("**fields: Unpack[t." + bodyType + "]");
      pyWire.push("payload=fields");
    }
    const names = filters.map((p) => p.name);
    if (filters.length) {
      tsArgs.push(
        "options:{" +
          names
            .map(
              (k) =>
                camel(k) +
                "?:" +
                (k === "limit"
                  ? "number"
                  : k === "active" || k === "being_deleted"
                    ? "boolean"
                    : "string"),
            )
            .join(";") +
          "}={}",
      );
      pyArgs.push(
        "*",
        ...names.map(
          (k) =>
            k +
            ": " +
            (k === "limit"
              ? "int"
              : k === "active" || k === "being_deleted"
                ? "bool"
                : "str") +
            " | None = None",
        ),
      );
      pyWire.push("query=query");
    }
    const pre = names.includes("project_id")
      ? "        if project_id is None: project_id = self._project\n"
      : "";
    const query = filters.length
      ? "        query: t." +
        op.operationId
          .split(/[._]/)
          .map((x) => x[0].toUpperCase() + x.slice(1))
          .join("") +
        "Query = {}\n" +
        names
          .map(
            (k) =>
              "        if " +
              k +
              (k === "active" || k === "being_deleted" ? "" : " is not None") +
              ': query["' +
              k +
              '"] = ' +
              (k === "limit"
                ? "str(limit)"
                : k === "active" || k === "being_deleted"
                  ? '"true"'
                  : k),
          )
          .join("\n") +
        "\n"
      : "";
    const pyMethod =
      "    def " +
      method +
      "(self" +
      (pyArgs.length ? ", " + pyArgs.join(", ") : "") +
      ") -> " +
      returnType +
      ':\n        """' +
      line +
      '"""\n' +
      pre +
      query +
      "        " +
      (returnType === "None" ? "" : "return ") +
      "self._api." +
      method +
      "(" +
      pyWire.join(", ") +
      ")";
    const pyIterator = filters.length
      ? "    def " +
        method.replace(/^list/, "iterate") +
        "(self, " +
        pyArgs.join(", ") +
        ") -> Iterator[t." +
        Object.entries(op.responses)
          .find(([s]) => s.startsWith("2"))[1]
          .content["application/json"].schema.properties.items.items.$ref.split(
            "/",
          )
          .pop() +
        ']:\n        """Fetch the next page only as needed."""\n' +
        pre +
        "        return self._api." +
        method.replace(/^list/, "iterate") +
        "(" +
        names
          .map(
            (k) =>
              k +
              "=" +
              (k === "limit"
                ? "50 if limit is None else limit"
                : k === "active" || k === "being_deleted"
                  ? '("true" if ' + k + " else None)"
                  : k),
          )
          .join(", ") +
        ")"
      : "";
    /** Emit native codecs for Effect and string query fields for HTTP. */
    function tsMethod(effect, iterate = false) {
      const values = names.map((k) => {
        const v = "options." + camel(k);
        if (k === "limit")
          return (
            "limit:" +
            (iterate || effect
              ? "options.limit??50"
              : "String(options.limit??50)")
          );
        if (k === "active" || k === "being_deleted")
          return "...(" + v + " && {" + k + ':"true" as const})';
        if (k === "project_id")
          return "...((options.projectId??projectId)!==undefined && {project_id:options.projectId??projectId})";
        return "...(" + v + "!==undefined && {" + k + ":" + v + "})";
      });
      const key = iterate ? method.replace(/^list/, "iterate") : method;
      const fields = iterate
        ? values
        : [
            ...wire,
            ...(names.length ? ["query:{" + values.join(",") + "}"] : []),
          ];
      const args = fields.length ? "{" + fields.join(",") + "}" : "";
      return (
        "/** " +
        (iterate ? "Iterate over " + line : line) +
        " */\n" +
        camel(key) +
        ":(" +
        tsArgs.join(",") +
        ")=>api." +
        group +
        "." +
        key +
        "(" +
        args +
        ")"
      );
    }
    methods.push({ pyMethod, pyIterator, tsMethod });
  }
  for (const effect of [false, true]) {
    const result = [
      "// Generated from the public API.",
      'import type { Client } from "./index.js";',
      'import {encode,type Input} from "' +
        (effect ? "../" : "./") +
        'fields.js";',
      "/** Apply the client project filter to job and usage lists. */",
      "export function operations(api:Client, projectId?:string){return {",
    ];
    for (const [group, methods] of groups) {
      result.push(camel(group) + ":{");
      if (group === "jobs")
        result.push("result:api.jobs.result, watch:api.jobs.watch,");
      for (const method of methods) {
        result.push(method.tsMethod(effect) + ",");
        if (method.pyIterator) result.push(method.tsMethod(effect, true) + ",");
      }
      result.push("},");
    }
    result.push("}}");
    writeFileSync(
      "src/" + (effect ? "effect/" : "") + "operations.ts",
      await format(result.join("\n"), { parser: "typescript" }),
    );
  }
  const bindings = [];
  for (const [group, methods] of groups) {
    const name = group
      .split("_")
      .map((x) => x[0].toUpperCase() + x.slice(1))
      .join("");
    python.push(
      "class _" +
        name +
        ':\n    """Flat ' +
        group +
        ' operations."""\n    def __init__(self, api: ' +
        name +
        ', project: str | None) -> None:\n        """Bind one group to this client."""\n        self._api, self._project = api, project' +
        (group === "jobs"
          ? "\n        self.result, self.watch = api.result, api.watch"
          : "") +
        "\n\n" +
        methods
          .flatMap((m) => [m.pyMethod, m.pyIterator])
          .filter(Boolean)
          .join("\n\n"),
    );
    bindings.push(
      "        self." + group + " = _" + name + "(api." + group + ", project)",
    );
  }
  python.push(
    'class Operations:\n    """Public methods generated from the same routes as Client."""\n    def __init__(self, api: Client, project: str | None) -> None:\n        """Bind all groups to one transport."""\n' +
      bindings.join("\n"),
  );
  return python;
}
