import type { Problem, UploadForm } from "./generated.js";

/** A failed API response. The request, bearer token and signed URLs stay out of the message. */
export class FelixError extends Error {
  constructor(
    readonly status: number,
    readonly problem?: Problem,
  ) {
    super(`Felix returned HTTP ${status}`);
    this.name = "FelixError";
  }
}

export type SignedForm = Pick<UploadForm, "url" | "fields" | "max_bytes">;

/** Post the signed fields unchanged, followed by the file. Never send a bearer token to storage. */
export async function upload(
  form: SignedForm,
  file: Blob,
  signal?: AbortSignal,
): Promise<void> {
  const destination = new URL(form.url);
  if (
    destination.protocol !== "https:" ||
    destination.username ||
    destination.password
  )
    throw new TypeError("Expected an HTTPS upload URL");
  if (!file.size || file.size > form.max_bytes)
    throw new RangeError("File outside the signed size limit");
  const body = new FormData();
  for (const [name, value] of Object.entries(form.fields))
    body.append(name, value);
  body.append("file", file, "file");
  const response = await fetch(destination, {
    method: "POST",
    body,
    signal,
    credentials: "omit",
    redirect: "error",
  });
  if (!response.ok) throw new FelixError(response.status);
}

/** Require a single HTTPS API origin before attaching a bearer token. */
export function apiOrigin(baseUrl: string, token: string) {
  const base = new URL(baseUrl);
  if (
    base.protocol !== "https:" ||
    base.href !== base.origin + "/" ||
    !token.trim()
  )
    throw new TypeError("Expected an HTTPS origin and a bearer token");
  return base;
}
