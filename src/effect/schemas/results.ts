// Generated from the Felix public contract.
import { Schema } from "effect";
import { EmbeddingModel } from "./jobs.js";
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

const pageFields = { page: PageNumber, blocks: Schema.Array(Block) };

const blocksInOrder = Schema.makeFilter(
  (page: { readonly page: number; readonly blocks: ReadonlyArray<Block> }) =>
    page.blocks.every(
      (block, i) => block.page === page.page && block.position === i,
    )
      ? undefined
      : "A page's blocks must be on that page, numbered in reading order from 0",
);

export const Page = Schema.Struct(pageFields)
  .check(blocksInOrder)
  .annotate({ identifier: "Page" });

export const FailedPage = Schema.Struct({
  page: PageNumber,
  reason: PartFailureReason,
}).annotate({
  identifier: "FailedPage",
});

const ascending = (numbers: ReadonlyArray<number>) =>
  numbers.every((number, i) => i === 0 || number > (numbers[i - 1] ?? 0));

export const Document = Schema.Struct({
  pages: Schema.Array(Page),
  failed: Schema.Array(FailedPage),
})
  .check(
    Schema.makeFilter((document) =>
      ascending(document.pages.map(({ page }) => page))
        ? undefined
        : "Pages must be in order, each once",
    ),
    Schema.makeFilter((document) => {
      const read = new Set(document.pages.map(({ page }) => page));
      const failed = document.failed.map(({ page }) => page);
      return ascending(failed) && !failed.some((page) => read.has(page))
        ? undefined
        : "Failed pages must be in order, each once, and none of them read";
    }),
  )
  .annotate({ identifier: "Document" });

export const EmbeddingDocument = Schema.Struct({
  model: EmbeddingModel,
  dimensions: positive,
  line_count: positive,
  missing: Schema.Array(
    Schema.Struct({
      first_line: positive,
      line_count: positive,
      reason: Schema.NullOr(PartFailureReason),
    }),
  ),
}).annotate({ identifier: "EmbeddingDocument" });
