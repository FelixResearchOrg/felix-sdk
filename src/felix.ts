import { createClient } from "./index.js";
import {
  configuration,
  ocrInput,
  embedInput,
  searchInput,
  type FelixOptions,
  type OcrOptions,
  type SearchOptions,
  type SubmitOptions,
} from "./config.js";
import { operations } from "./operations.js";
import { download, progress } from "./results.js";

export interface Felix extends ReturnType<typeof operations> {}
/** A client bound to an API origin and optionally one default project. */
export class Felix {
  readonly #settings: ReturnType<typeof configuration>;
  readonly raw: ReturnType<typeof createClient>;
  /** Resolve configuration once, keeping credentials out of enumerable properties. */
  constructor(options: FelixOptions = {}) {
    const config = (this.#settings = configuration(options));
    this.raw = createClient({ ...config, token: config.apiKey });
    Object.assign(this, operations(this.raw, config.projectId));
  }
  /** Create an independent client for another project without changing concurrent calls. */
  project(projectId: string) {
    return new Felix({ ...this.#settings, projectId });
  }
  /** Show the calling key's grants. */
  access() {
    return this.raw.api_keys.access();
  }
  /** Upload one document and return its job ID as soon as storage accepts the file. */
  async ocr(file: Blob | string, options: OcrOptions = {}) {
    const input = await ocrInput(file, options, this.#settings.projectId);
    return (await this.raw.jobs.create({ ...input, signal: options.signal }))
      .id;
  }
  /** Upload one or many texts, preserving input order and duplicate rows. */
  async embed(
    text: string | readonly string[] | Blob,
    options: SubmitOptions = {},
  ) {
    const input = embedInput(text, options, this.#settings.projectId);
    return (await this.raw.jobs.create({ ...input, signal: options.signal }))
      .id;
  }
  /** Submit a separate billable indexing job for a finished OCR document. */
  async index(
    jobId: string,
    options: { idempotencyKey?: string; signal?: AbortSignal } = {},
  ) {
    return (
      await this.raw.jobs.index({
        params: { job_id: jobId },
        payload: {
          idempotency_key: options.idempotencyKey ?? crypto.randomUUID(),
        },
        signal: options.signal,
      })
    ).id;
  }
  /** Search published content, applying the configured project when no filter is given. */
  search(query: string, options: SearchOptions = {}) {
    return this.raw.search.search({
      payload: searchInput(query, options, this.#settings.projectId),
    });
  }
}
export { progress, download };
export type { FelixOptions, SubmitOptions, OcrOptions, SearchOptions };
