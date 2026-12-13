// Generated from the Felix public contract.
import { Schema } from "effect";
import { PageNumber } from "./pages.js";
const count = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0));
const positive = Schema.Int.check(Schema.isGreaterThanOrEqualTo(1));
const share = Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 }));
export const Box = Schema.Struct({
  left: share,
  top: share,
  right: share,
  bottom: share,
}).check(
  Schema.makeFilter((box) =>
    box.left < box.right && box.top < box.bottom
      ? undefined
      : "A box's edges are out of order",
  ),
);
const blockFields = {
  page: PageNumber,
  position: count,
  box: Box,
  text: Schema.String,
};
export const chart = Schema.optionalKey(Schema.Literal(true));
export const TableCell = Schema.Struct({
  row: count,
  column: count,
  row_span: positive,
  column_span: positive,
  text: Schema.String,
});
export const Block = Schema.Union([
  Schema.Struct({
    kind: Schema.Literal("heading"),
    ...blockFields,
    level: Schema.Literals([1, 2]),
  }),
  Schema.Struct({
    kind: Schema.Literals(["paragraph", "list_item"]),
    ...blockFields,
  }),
  Schema.Struct({
    kind: Schema.Literal("table"),
    ...blockFields,
    cells: Schema.Array(TableCell),
  }),
  Schema.Struct({
    kind: Schema.Literal("figure"),
    ...blockFields,
    chart,
    caption: Schema.NullOr(Schema.String),
  }),
]).annotate({ identifier: "Block" });
export type Block = typeof Block.Type;
const [heading, prose, table, figure] = Block.members;
export const BlockKind = Schema.Literals([
  heading.fields.kind.literal,
  ...prose.fields.kind.literals,
  table.fields.kind.literal,
  figure.fields.kind.literal,
]);
export type BlockKind = typeof BlockKind.Type;
export const PartFailureReason = Schema.Literals([
  "no_gpu",
  "place_lapsed",
  "unreadable",
  "model_failed",
  "result_invalid",
]);
export type PartFailureReason = typeof PartFailureReason.Type;
