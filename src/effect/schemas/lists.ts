// Generated from the Felix public contract.
import { Effect, Schema } from "effect";
export const Cursor = Schema.String.check(
  Schema.isBetweenLength(1, 512),
  Schema.isPattern(/^[A-Za-z0-9_-]+$/),
);
export type Cursor = typeof Cursor.Type;
export const defaultPageLimit = 50;
export const maxPageLimit = 100;
export const ListQuery = Schema.Struct({
  cursor: Schema.optionalKey(Cursor),
  limit: Schema.FiniteFromString.check(
    Schema.isInt(),
    Schema.isBetween({ minimum: 1, maximum: maxPageLimit }),
  ).pipe(
    Schema.withDecodingDefaultKey(Effect.succeed(String(defaultPageLimit))),
  ),
});
export type ListQuery = typeof ListQuery.Type;
export const IdempotencyKey = Schema.String.check(
  Schema.isBetweenLength(1, 255),
  Schema.isPattern(/^[\x21-\x7E]+$/),
);
export type IdempotencyKey = typeof IdempotencyKey.Type;
export const ListPage = <Item extends Schema.Top>(item: Item) =>
  Schema.Struct({
    items: Schema.Array(item),
    next_cursor: Schema.NullOr(Cursor),
  });
