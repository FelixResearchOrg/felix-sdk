import type { Options } from "./index.js";
import type { FileJob } from "./submission.js";
import type { SearchInput } from "./generated.js";

export interface FelixOptions extends Partial<Omit<Options, "token">> {
  apiKey?: string;
  /** Filter search, jobs and usage reads. Submissions always require their own ID. */
  projectId?: string;
}
export interface SubmitOptions {
  projectId: string;
  fileName?: string;
  idempotencyKey?: string;
  signal?: AbortSignal;
}
export interface OcrOptions extends SubmitOptions {
  pages?: string;
}
export interface SearchOptions {
  projectId?: string;
  exceptProjectId?: string;
  limit?: number;
}

type NodeRuntime = {
  env: Record<string, string | undefined>;
  getBuiltinModule?(id: "node:fs"): { openAsBlob(path: string): Promise<Blob> };
  getBuiltinModule?(id: "node:path"): { basename(path: string): string };
};
/** Leave browser bundles free of Node dependencies. */
function runtime() {
  return (globalThis as { process?: NodeRuntime }).process;
}

/** Resolve environment defaults once per root client. */
export function configuration(options: FelixOptions) {
  const env = runtime()?.env;
  const baseUrl =
    options.baseUrl ??
    env?.FELIX_BASE_URL ??
    "https://api.cloud.felixresearch.com";
  const apiKey = options.apiKey ?? env?.FELIX_API_KEY;
  if (!apiKey?.trim()) throw new TypeError("Set FELIX_API_KEY or pass apiKey");
  return {
    ...options,
    baseUrl,
    apiKey,
    projectId: options.projectId ?? env?.FELIX_PROJECT_ID,
    realtimeUrl: options.realtimeUrl ?? env?.FELIX_REALTIME_URL,
  };
}

/** Require a destination before opening a file or starting any work. */
function project(options: SubmitOptions) {
  const id = options?.projectId;
  if (typeof id !== "string" || !id.trim())
    throw new TypeError("Pass projectId on every OCR or embedding submission");
  return {
    project_id: id,
    idempotency_key: options.idempotencyKey,
    file_name: options.fileName,
  };
}

/** Use a file-backed Blob for local paths. Leave a supplied browser File or Blob intact. */
export async function ocrInput(
  file: Blob | string,
  options: OcrOptions,
): Promise<FileJob> {
  const fields = project(options);
  options.signal?.throwIfAborted();
  if (typeof file === "string") {
    const node = runtime();
    if (!node?.getBuiltinModule)
      throw new TypeError(
        "Paths require Node.js 22.3 or newer. In a browser pass a File or Blob.",
      );
    fields.file_name ??= node.getBuiltinModule("node:path").basename(file);
    file = await node.getBuiltinModule("node:fs").openAsBlob(file);
  }
  return { kind: "ocr", file, ...fields, pages: options.pages };
}

/** A string always means one text, including when it looks like a path. */
export function embedInput(
  text: string | readonly string[] | Blob,
  options: SubmitOptions,
): FileJob {
  const fields = project(options);
  return text instanceof Blob
    ? { kind: "embedding", file: text, ...fields }
    : {
        kind: "embedding",
        texts: typeof text === "string" ? [text] : text,
        ...fields,
      };
}

/** Respect a caller's explicit inclusion or exclusion filter. */
export function searchInput(
  query: string,
  options: SearchOptions,
  projectId?: string,
): SearchInput {
  const id =
    options.projectId ??
    (options.exceptProjectId === undefined ? projectId : undefined);
  if (id !== undefined && options.exceptProjectId !== undefined)
    throw new TypeError("Choose one project filter");
  return {
    query,
    ...(id !== undefined && { project_id: id }),
    ...(options.exceptProjectId !== undefined && {
      except_project_id: options.exceptProjectId,
    }),
    ...(options.limit !== undefined && { limit: options.limit }),
  };
}
