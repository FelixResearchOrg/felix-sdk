import { activeStatuses } from "./generated.js";
import type {
  Document,
  EmbeddingDocument,
  Job,
  JobDownload,
  JobsGetResultResponse,
  Client,
} from "./generated.js";
import { FelixError } from "./storage.js";

export type State = Pick<
  Job,
  "id" | "run" | "kind" | "status" | "parts_done" | "part_count"
>;
type ResultQuery = NonNullable<
  Parameters<Client["jobs"]["get_result"]>[0]["query"]
>;
type Output = NonNullable<ResultQuery["output"]>;
type ResultHeaders = JobsGetResultResponse["headers"];
type Link = Pick<JobDownload, "file" | "url" | "run">;
export type JobResult<J extends State = Job> = { job: J } & (
  | { outcome: "unsuccessful"; kind: J["kind"] }
  | ({
      outcome: "complete" | "partial";
      kind: "ocr";
    } & (
      | { output: "json"; document: Document }
      | { output: "markdown"; markdown: string }
    ))
  | {
      outcome: "complete" | "partial";
      kind: "embedding";
      summary: EmbeddingDocument;
      vectors: Float32Array[];
    }
  | { outcome: "complete" | "partial"; kind: "indexing" }
);
export interface ResultOptions<J extends State = Job> {
  output?: "json" | "markdown";
  timeoutMs?: number;
  signal?: AbortSignal;
  onProgress?: (job: J) => void;
}

/** A stopped wait never cancels or retries the paid job. */
export class ResultError extends Error {
  readonly _tag = "ResultError";
  constructor(
    readonly job_id: string,
    message: string,
    readonly run?: number,
  ) {
    super(message);
    this.name = "ResultError";
  }
}

/** Only active states need another read. */
export function active(job: State) {
  return activeStatuses.some((status) => status === job.status);
}

/** Bound polling delays, respect the caller's cancellation and remove idle listeners. */
export function pause(ms: number, signal: AbortSignal) {
  signal.throwIfAborted();
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, ms);
    /** Tear down the timer if the caller stops waiting. */
    function stop() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener("abort", stop, { once: true });
  });
}

/** Parse only Felix's C-order, little-endian float32 NumPy v1 format, without evaluating a header. */
function matrix(bytes: ArrayBuffer, summary: EmbeddingDocument) {
  const view = new DataView(bytes);
  const offset = 10 + view.getUint16(8, true);
  const { line_count: rows, dimensions: width } = summary;
  const header = new TextDecoder()
    .decode(new Uint8Array(bytes, 10, offset - 10))
    .trim();
  const shape =
    "{'descr': '<f4', 'fortran_order': False, 'shape': (" +
    rows +
    ", " +
    width +
    "), }";
  if (
    view.getUint32(0) !== 0x934e554d ||
    view.getUint32(4) !== 0x50590100 ||
    header !== shape ||
    offset % 4 ||
    !Number.isSafeInteger(rows) ||
    rows < 1 ||
    rows > 10000 ||
    !Number.isSafeInteger(width) ||
    width < 1 ||
    bytes.byteLength !== offset + 4 * rows * width
  )
    throw new Error("Invalid vector matrix");
  if (new Uint8Array(new Uint16Array([1]).buffer)[0] !== 1)
    for (let i = offset; i < bytes.byteLength; i += 4)
      view.setUint32(i, view.getUint32(i, true));
  return Array.from(
    { length: rows },
    (_, i) => new Float32Array(bytes, offset + i * width * 4, width),
  );
}

/** Match the requested files to the observed run before sending anything to signed storage. */
async function readFiles<J extends State>(
  job: J,
  resolve: (output: Output) => Promise<ResultHeaders>,
  signal: AbortSignal,
  output: "json" | "markdown",
): Promise<JobResult<J>> {
  const outcome = job.status === "completed" ? "complete" : "partial";
  if (job.kind === "indexing") return { job, kind: job.kind, outcome };
  const kind = job.kind;
  if (kind !== "ocr" && output === "markdown")
    throw new ResultError(job.id, "Markdown requires an OCR job", job.run);
  const names: Output[] = kind === "ocr" ? [output] : ["json", "vectors"];
  const files = await Promise.all(
    names.map(async (name) => {
      const headers = await resolve(name);
      if (
        !("location" in headers) ||
        headers["x-felix-run"] !== String(job.run)
      )
        throw new ResultError(
          job.id,
          "Result missing or from a different run",
          job.run,
        );
      const url = new URL(headers.location);
      if (url.protocol !== "https:" || url.username || url.password)
        throw new ResultError(job.id, "Invalid download URL", job.run);
      return url;
    }),
  );
  const stop = new AbortController();
  try {
    const [json, other] = await Promise.all(
      files.map(async (url) => {
        const response = await fetch(url, {
          signal: AbortSignal.any([signal, stop.signal]),
          credentials: "omit",
          redirect: "error",
        });
        if (response.status !== 200) throw new FelixError(response.status);
        return response.arrayBuffer();
      }),
    );
    const decode = new TextDecoder("utf-8", { fatal: true });
    if (kind === "ocr" && output === "markdown")
      return { job, kind, outcome, output, markdown: decode.decode(json) };
    const doc = JSON.parse(decode.decode(json));
    if (kind === "ocr" && Array.isArray(doc.pages) && Array.isArray(doc.failed))
      return {
        job,
        kind,
        outcome,
        document: doc,
        output: "json",
      };
    if (kind === "embedding" && Array.isArray(doc.missing) && other)
      return { job, kind, outcome, summary: doc, vectors: matrix(other, doc) };
    throw new Error("Invalid result");
  } finally {
    stop.abort();
  }
}

/** Poll the job separately from file availability. Refresh expired links once, never a different run. */
export async function waitForResult<J extends State>(
  id: string,
  get: (signal: AbortSignal) => Promise<J>,
  resolve: (output: Output, signal: AbortSignal) => Promise<ResultHeaders>,
  {
    signal: caller,
    timeoutMs = 300000,
    onProgress,
    output = "json",
  }: ResultOptions<J> = {},
): Promise<JobResult<J>> {
  if (output !== "json" && output !== "markdown")
    throw new TypeError("Expected json or markdown");
  if (
    !Number.isSafeInteger(timeoutMs) ||
    timeoutMs <= 0 ||
    timeoutMs > 2147483647
  )
    throw new RangeError("Invalid timeoutMs");
  const timeout = AbortSignal.timeout(timeoutMs);
  const signal = caller ? AbortSignal.any([caller, timeout]) : timeout;
  let previous = "",
    delay = 500;
  /** Retry only safe reads and honour the service's rate limit. */
  async function read<T>(call: (signal: AbortSignal) => Promise<T>) {
    for (let n = 0; ; n++) {
      signal.throwIfAborted();
      try {
        return await call(signal);
      } catch (error) {
        const p = error instanceof FelixError ? error.problem : error;
        const rate =
          p &&
          typeof p === "object" &&
          "code" in p &&
          p.code === "rate_limited";
        if (
          n >= 2 ||
          (!rate &&
            !(
              error instanceof FelixError &&
              [429, 502, 503, 504].includes(error.status)
            ))
        )
          throw error;
        const seconds = rate && "retry_after" in p ? Number(p.retry_after) : 0;
        await pause(
          Math.min(timeoutMs, Math.max(500 * 2 ** n, seconds * 1000 || 0)),
          signal,
        );
      }
    }
  }
  try {
    let job = await read(get);
    while (true) {
      const key = [job.run, job.status, job.parts_done, job.part_count].join(
        "/",
      );
      if (key !== previous) {
        onProgress?.(job);
        previous = key;
        delay = 500;
      }
      if (!active(job)) break;
      await pause(delay * (0.9 + Math.random() * 0.2), signal);
      delay = Math.min(5000, delay * 2);
      job = await read(get);
    }
    if (job.status !== "completed" && job.status !== "completed_with_errors")
      return { job, kind: job.kind, outcome: "unsuccessful" };
    for (let n = 0; ; n++) {
      try {
        return await readFiles(
          job,
          (name) => read((s) => resolve(name, s)),
          signal,
          output,
        );
      } catch (error) {
        if (
          !n &&
          error instanceof FelixError &&
          [401, 403].includes(error.status)
        )
          continue;
        if (error instanceof ResultError) throw error;
        throw new ResultError(
          id,
          "Could not download or decode the result",
          job.run,
        );
      }
    }
  } catch (error) {
    caller?.throwIfAborted();
    if (timeout.aborted)
      throw new ResultError(id, "Timed out waiting for the job");
    throw error;
  }
}

/** Summarise an observed job without polling or guessing unknown totals. */
export function progress(job: State) {
  return {
    done: !active(job),
    successful: job.status === "completed",
    partial: job.status === "completed_with_errors",
    percent: job.part_count
      ? Math.floor((100 * job.parts_done) / job.part_count)
      : null,
  };
}

/** Stream a single signed file without buffering it or forwarding client credentials. */
export async function download(
  link: Link,
  run: number | null,
  signal?: AbortSignal,
) {
  const url = new URL(link.url);
  if (
    link.run !== run ||
    url.protocol !== "https:" ||
    url.username ||
    url.password
  )
    throw new TypeError("Invalid download or run");
  const response = await fetch(url, {
    credentials: "omit",
    redirect: "error",
    signal,
  });
  if (response.status !== 200 || !response.body)
    throw new FelixError(response.status);
  return response.body;
}
