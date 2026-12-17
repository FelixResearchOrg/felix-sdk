type Camel<K extends string> = K extends `${infer Head}_${infer Tail}`
  ? `${Head}${Capitalize<Camel<Tail>>}`
  : K;
export type Input<T> = { [K in keyof T as Camel<K & string>]: T[K] };
/** Map top-level SDK options. Preserve nested records and user-defined keys verbatim. */
export function encode(fields: object) {
  return Object.fromEntries(
    Object.entries(fields).map(([k, v]) => [
      k.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase()),
      v,
    ]),
  );
}
