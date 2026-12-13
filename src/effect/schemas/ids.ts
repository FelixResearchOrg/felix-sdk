// Generated from the Felix public contract.
import { Schema } from "effect";
export const Id = Schema.String.check(
  Schema.isPattern(
    /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u,
    {
      expected: "a version 7 UUID in lower case",
    },
  ),
);
export type Id = typeof Id.Type;
export const OrganisationId = Id.pipe(Schema.brand("OrganisationId"));
export type OrganisationId = typeof OrganisationId.Type;
