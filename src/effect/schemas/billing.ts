// Generated from the Felix public contract.
import { Schema, SchemaTransformation } from "effect";
export const Plan = Schema.Literals(["individual", "team"]);
export type Plan = typeof Plan.Type;
export const CreditEntryKind = Schema.Literals([
  "grant",
  "monthly",
  "purchase",
  "transfer",
]);
export type CreditEntryKind = typeof CreditEntryKind.Type;
export const millionthsPerCredit = 1000000n;
export const maxMillionths = 2n ** 63n - 1n;
export const Credits = Schema.String.check(
  Schema.isPattern(/^(0|[1-9]\d{0,12})(\.\d{1,6})?$/u),
).pipe(
  Schema.decodeTo(
    Schema.BigInt.check(
      Schema.isBetweenBigInt({ minimum: 0n, maximum: maxMillionths }),
    ),
    SchemaTransformation.transform({
      decode: (text) => {
        const [whole = "0", fraction = ""] = text.split(".");
        return (
          BigInt(whole) * millionthsPerCredit + BigInt(fraction.padEnd(6, "0"))
        );
      },
      encode: (millionths) => {
        const fraction = (millionths % millionthsPerCredit)
          .toString()
          .padStart(6, "0")
          .replace(/0+$/, "");
        const whole = millionths / millionthsPerCredit;
        return fraction === "" ? `${whole}` : `${whole}.${fraction}`;
      },
    }),
  ),
);
export type Credits = typeof Credits.Type;
