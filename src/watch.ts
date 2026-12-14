import { active, pause, type State } from "./results.js";

/** A transport failure contains no single-use URL or event data. */
export class WatchError extends Error {
  readonly _tag = "WatchError";
  constructor(message: string) {
    super(message);
    this.name = "WatchError";
  }
}

/** Coalesce notices into a single pending refresh while the caller consumes a snapshot. */
function subscribe(url: URL, id: string, signal: AbortSignal) {
  const socket = new WebSocket(url);
  type Progress = Pick<State, "run" | "parts_done" | "part_count">;
  let pending: Progress | "refresh" | undefined;
  let closed = false,
    failure: WatchError | undefined,
    subscribed = false;
  let wake: (() => void) | undefined;
  /** Release the waiting consumer. */
  function notify() {
    wake?.();
    wake = undefined;
  }
  /** Never reuse a ticket or wait indefinitely for an acknowledgement. */
  function close() {
    closed = true;
    notify();
    socket.close();
  }
  const ack = setTimeout(close, 15000);
  let pong: ReturnType<typeof setTimeout> | undefined;
  let ping: ReturnType<typeof setInterval> | undefined;
  socket.onopen = () => {
    socket.send(
      JSON.stringify({ channel: "jobs", action: "subscribe", job_id: id }),
    );
    ping = setInterval(() => {
      if (socket.readyState === 1) {
        socket.send(JSON.stringify({ channel: "connection", action: "ping" }));
        pong = setTimeout(close, 15000);
      }
    }, 240000);
  };
  socket.onclose = socket.onerror = () => {
    closed = true;
    notify();
  };
  socket.onmessage = ({ data }) => {
    let m;
    try {
      m = JSON.parse(data);
    } catch {
      failure = new WatchError("Invalid realtime response");
      close();
      return;
    }
    if (m?.channel === "jobs" && m.job_id !== id) return;
    if (m?.type === "error" || m?.type === "unsubscribed") {
      failure = new WatchError("Job subscription refused");
      close();
      return;
    }
    if (m?.channel === "connection" && m.type === "connection_ends") {
      close();
      return;
    }
    if (m?.channel === "connection" && m.type === "pong") {
      clearTimeout(pong);
      if (subscribed) {
        pending = "refresh";
        notify();
      }
    }
    if (m?.channel !== "jobs") return;
    if (m.type === "subscribed") {
      clearTimeout(ack);
      subscribed = true;
    }
    if (
      subscribed &&
      ["subscribed", "job.progress", "job.ended"].includes(m.type)
    ) {
      if (
        m.type === "job.progress" &&
        pending !== "refresh" &&
        Number.isSafeInteger(m.run) &&
        Number.isSafeInteger(m.parts_done) &&
        Number.isSafeInteger(m.part_count) &&
        m.parts_done >= 0 &&
        m.parts_done <= m.part_count
      ) {
        if (
          !pending ||
          m.run > pending.run ||
          (m.run === pending.run && m.parts_done > pending.parts_done)
        )
          pending = {
            run: m.run,
            parts_done: m.parts_done,
            part_count: m.part_count,
          };
      } else pending = "refresh";
      notify();
    }
  };
  signal.addEventListener("abort", close, { once: true });
  return {
    /** A notification means read the authoritative job, including after reconnect. */
    async changed() {
      if (!closed && !pending)
        await new Promise<void>((resolve) => {
          wake = resolve;
        });
      signal.throwIfAborted();
      if (failure) throw failure;
      const event = pending;
      pending = undefined;
      return event;
    },
    /** Close on completion, interruption or early return. */
    dispose() {
      signal.removeEventListener("abort", close);
      clearTimeout(ack);
      clearInterval(ping);
      clearTimeout(pong);
      socket.onopen = socket.onmessage = socket.onclose = socket.onerror = null;
      close();
    },
  };
}

/** Subscribe before reading to cover completion races. Reconnect with a fresh ticket after gaps. */
export async function* watch<J extends State>(
  id: string,
  address: string | undefined,
  ticket: (signal: AbortSignal) => Promise<{ ticket: string }>,
  get: (signal: AbortSignal) => Promise<J>,
  signal = new AbortController().signal,
) {
  if (!address)
    throw new WatchError("Configure realtimeUrl for a signed-in user");
  const url = new URL(address);
  if (
    url.protocol !== "wss:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new WatchError("Expected a secure WebSocket address");
  let previous = "",
    reconnects = 0;
  while (true) {
    signal.throwIfAborted();
    const issued = await ticket(signal);
    signal.throwIfAborted();
    url.searchParams.set("ticket", issued.ticket);
    const channel = subscribe(url, id, signal);
    let job: J | undefined;
    try {
      while (true) {
        const update = await channel.changed();
        if (!update) break;
        if (update === "refresh" || !job || update.run > job.run)
          job = await get(signal);
        else {
          if (update.run < job.run || update.parts_done < job.parts_done)
            continue;
          job = { ...job, ...update, status: "running" };
        }
        const current = [
          job.run,
          job.status,
          job.parts_done,
          job.part_count,
        ].join("/");
        if (previous !== current) {
          previous = current;
          reconnects = 0;
          yield job;
        }
        if (!active(job)) return;
      }
    } finally {
      channel.dispose();
    }
    if (++reconnects > 5)
      throw new WatchError("Realtime disconnected. Resume with the job ID.");
    await pause(250 * 2 ** (reconnects - 1), signal);
  }
}
