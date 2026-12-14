import { paged, type Client } from "./generated.js";

type Entry = (typeof paged)[number];
type PageCall<E extends Entry> = Client[E[0]][E[1] & keyof Client[E[0]]];
type Options<E extends Entry> =
  PageCall<E> extends (options?: { query?: infer Q }) => unknown
    ? Omit<Q, "limit"> & { limit?: number }
    : never;
type Item<E extends Entry> =
  PageCall<E> extends (...args: never[]) => Promise<{ items: Array<infer A> }>
    ? A
    : never;
export type Iterators = {
  [G in Entry[0]]: {
    [E in Extract<Entry, readonly [G, string, string]> as E[2]]: (
      options?: Options<E> & { signal?: AbortSignal },
    ) => AsyncIterableIterator<Item<E>>;
  };
};

/** A server that repeats its cursor cannot make progress. */
export function nextCursor(cursor: string | undefined, next: string | null) {
  if (next !== null && (!next || next === cursor))
    throw new Error("Invalid continuation cursor");
  return next;
}

/** Install only the iterators for routes with a cursor in their contract. */
export function paginate(api: Client): Client & Iterators {
  for (const [group, method, each] of paged) {
    const list =
      method === "list"
        ? api[group as Exclude<typeof group, "credits">].list
        : api.credits[method];
    /** Fetch no more pages once the consumer stops. */
    async function* iterate({
      limit = 50,
      signal,
      ...filters
    }: { limit?: number; cursor?: string } & { signal?: AbortSignal } = {}) {
      let cursor: string | null | undefined = filters.cursor;
      do {
        signal?.throwIfAborted();
        const page = await list({
          query: { ...filters, limit: String(limit), cursor },
          signal,
        });
        yield* page.items;
        cursor = nextCursor(cursor, page.next_cursor);
      } while (cursor !== null);
    }
    Object.assign(api[group], { [each]: iterate });
  }
  return api as Client & Iterators;
}
