import {
  type WebhookEvent,
  endedOutcomes,
  progressPercents,
} from "./generated.js";

/** Reject malformed, stale or unauthenticated messages without exposing their contents. */
export class WebhookError extends Error {
  readonly _tag = "WebhookError";
  constructor() {
    super("Invalid or expired Felix webhook");
    this.name = "WebhookError";
  }
}

/** Authenticate the exact bytes before parsing. Deduplicate the returned ID at the receiver. */
export async function verifyWebhook(
  body: Uint8Array,
  headers: HeadersInit,
  secret: string,
): Promise<{ id: string; event: WebhookEvent }> {
  try {
    const h = new Headers(headers),
      id = h.get("webhook-id"),
      ts = h.get("webhook-timestamp");
    if (
      !id ||
      !/^[\w-]+$/.test(id) ||
      !ts ||
      !/^\d+$/.test(ts) ||
      Math.abs(Math.floor(Date.now() / 1000) - Number(ts)) > 300 ||
      !/^whsec_[A-Za-z0-9+/]{32,88}={0,2}$/.test(secret)
    )
      throw new WebhookError();
    const raw = Uint8Array.from(atob(secret.slice(6)), (c) => c.charCodeAt(0));
    if (raw.length < 24 || raw.length > 64) throw new WebhookError();
    const key = await crypto.subtle.importKey(
      "raw",
      raw,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const prefix = new TextEncoder().encode(id + "." + ts + ".");
    const bytes = new Uint8Array(prefix.length + body.length);
    bytes.set(prefix);
    bytes.set(body, prefix.length);
    for (const signature of (h.get("webhook-signature") ?? "").split(" ")) {
      if (!/^v1,[A-Za-z0-9+/]{43}=$/.test(signature)) continue;
      const mac = Uint8Array.from(atob(signature.slice(3)), (c) =>
        c.charCodeAt(0),
      );
      if (!(await crypto.subtle.verify("HMAC", key, mac, bytes))) continue;
      const event = JSON.parse(
        new TextDecoder("utf-8", { fatal: true }).decode(
          bytes.subarray(prefix.length),
        ),
      );
      if (
        typeof event?.timestamp !== "string" ||
        !Number.isFinite(Date.parse(event.timestamp)) ||
        typeof event.data?.job_id !== "string" ||
        !event.data.job_id
      )
        break;
      if (
        event.type === "job.progress"
          ? progressPercents.includes(event.data.percent)
          : event.type === "job.ended" &&
            endedOutcomes.includes(event.data.outcome)
      )
        return { id, event };
    }
  } catch {
    /* Never include submitted input or the key in errors. */
  }
  throw new WebhookError();
}
