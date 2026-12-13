// Generated from the Felix public contract.
import { Result, Schema } from "effect";
export const maxPagesPerJob = 5000;
export const PageNumber = Schema.Int.check(Schema.isGreaterThanOrEqualTo(1));
const maxDigits = 9;
const part = new RegExp(
  `^(\\d{1,${maxDigits}})(?:\\s*-\\s*(\\d{1,${maxDigits}}))?$`,
);
const maxChoiceLength = maxPagesPerJob * (2 * maxDigits + 5);
const nth = (index: number): string => `Part ${index + 1}`;
const number = (digits: string): number | undefined =>
  digits.startsWith("0") ? undefined : Number(digits);
export const parsePages = (
  text: string,
  limit: number = maxPagesPerJob,
): Result.Result<ReadonlyArray<number>, string> => {
  const ranges: Array<readonly [number, number]> = [];
  let count = 0;
  for (const [index, raw] of text.split(",").entries()) {
    const written = raw.trim();
    const match = part.exec(written);
    const first = match?.[1] === undefined ? undefined : number(match[1]);
    const last = match?.[2] === undefined ? first : number(match[2]);
    if (match === null || first === undefined || last === undefined) {
      return Result.fail(
        `${nth(index)} is not a page or a range of pages, counted from 1`,
      );
    }
    if (last < first) return Result.fail(`${nth(index)} runs backwards`);
    const previous = ranges.at(-1);
    if (previous !== undefined && first <= previous[1]) {
      if (first === previous[0] && last === previous[1]) {
        return Result.fail(`${nth(index)} repeats the part before it`);
      }
      return Result.fail(
        first >= previous[0]
          ? `${nth(index)} overlaps the part before it`
          : `${nth(index)} is out of order`,
      );
    }
    count += last - first + 1;
    if (count > limit)
      return Result.fail(`More than ${limit} pages are chosen`);
    ranges.push([first, last]);
  }
  return Result.succeed(
    ranges.flatMap(([first, last]) =>
      Array.from({ length: last - first + 1 }, (_, i) => first + i),
    ),
  );
};
export const PageChoice = Schema.String.check(
  Schema.isMaxLength(maxChoiceLength),
  Schema.makeFilter((text: string) =>
    Result.match(parsePages(text), {
      onSuccess: () => undefined,
      onFailure: (reason) => reason,
    }),
  ),
);
export type PageChoice = typeof PageChoice.Type;
