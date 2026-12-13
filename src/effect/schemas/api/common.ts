// Generated from the Felix public contract.
import { Schema } from "effect";
export const Timestamp = Schema.DateTimeUtcFromString;
export const Email = Schema.String.check(
  Schema.isMaxLength(320),
  Schema.isPattern(/^[^\s@]+@[^\s@]+$/),
);
export const storableText = Schema.makeFilter((text: string) =>
  text.isWellFormed() && !text.includes("\u0000")
    ? undefined
    : "The text holds a character that cannot be stored.",
);
export const Label = Schema.String.check(
  Schema.isBetweenLength(1, 100),
  Schema.isTrimmed(),
  storableText,
);
export type Label = typeof Label.Type;
