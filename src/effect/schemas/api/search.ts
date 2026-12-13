// Generated from the Felix public contract.
import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import { NotFound, TeamPlanRequired } from "../errors.js";
import { Id } from "../ids.js";
import { maxPageLimit } from "../lists.js";
import { PageNumber } from "../pages.js";
import { BlockKind, chart } from "../results.js";
import { access } from "./access-rule.js";
export const SearchInput = Schema.Struct({
  query: Schema.String.check(Schema.isBetweenLength(1, 1000)),
  project_id: Schema.optionalKey(Id),
  except_project_id: Schema.optionalKey(Id),
  limit: Schema.optionalKey(
    Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: maxPageLimit })),
  ),
})
  .check(
    Schema.makeFilter((input) =>
      input.project_id !== undefined && input.except_project_id !== undefined
        ? "Name a project, or a project to leave out, not both"
        : undefined,
    ),
  )
  .annotate({ identifier: "SearchInput" });
export const SearchResult = Schema.Struct({
  job_id: Id,
  project_id: Id,
  page: PageNumber,
  position: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  kind: BlockKind,
  chart,
  text: Schema.String,
}).annotate({ identifier: "SearchResult" });
export const SearchResults = Schema.Struct({
  searched_by: Schema.Literal("keywords"),
  results: Schema.Array(SearchResult),
}).annotate({ identifier: "SearchResults" });
export const SearchGroup = HttpApiGroup.make("search").add(
  HttpApiEndpoint.post("search", "/search", {
    payload: SearchInput,
    success: SearchResults,
    error: [TeamPlanRequired, NotFound],
  }).annotateMerge(
    access({ key_scopes: ["search"], permission_for_all: "jobs:read-all" }),
  ),
);
