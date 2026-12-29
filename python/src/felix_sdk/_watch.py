"""Single-job, signed-in realtime updates. The optional client is imported lazily."""

import json
import time
from collections.abc import Callable, Generator
from urllib.parse import urlencode, urlsplit

from . import types as t
from ._http import find_proxy


class WatchError(Exception):
    """A subscription failed. No ticket or socket URL appears in the message."""


def watch(
    job_id: str,
    address: str | None,
    ticket: Callable[[], t.RealtimeTicket],
    get: Callable[[str], t.Job],
) -> Generator[t.Job, None, None]:
    """Resynchronise after every subscription and discard duplicate notifications."""
    if not address:
        raise WatchError("Configure realtime_url for a signed-in user")
    url = urlsplit(address)
    if (
        url.scheme != "wss"
        or not url.hostname
        or url.username is not None
        or url.query
        or url.fragment
    ):
        raise WatchError("Expected a secure WebSocket address")
    try:
        from websockets.exceptions import WebSocketException
        from websockets.sync.client import connect
    except ImportError:
        raise WatchError("Install felix-sdk[realtime] to use jobs.watch") from None
    proxy = find_proxy(url.netloc)
    previous = None
    failures = 0
    while True:
        dest = address + "?" + urlencode({"ticket": ticket()["ticket"]})
        try:
            with connect(
                dest,
                open_timeout=15,
                close_timeout=2,
                proxy=proxy.geturl() if proxy else None,
            ) as socket:
                socket.send(
                    json.dumps(
                        {"channel": "jobs", "action": "subscribe", "job_id": job_id}
                    )
                )
                job: t.Job | None = None
                subscribed = False
                pinged = False
                while True:
                    try:
                        message = json.loads(
                            socket.recv(
                                timeout=240 if subscribed and not pinged else 15
                            )
                        )
                    except TimeoutError:
                        if not subscribed or pinged:
                            break
                        socket.send('{"channel":"connection","action":"ping"}')
                        pinged = True
                        continue
                    pinged = False
                    if not isinstance(message, dict):
                        raise WatchError("Invalid realtime response")
                    kind = message.get("type")
                    if (
                        message.get("channel") == "jobs"
                        and message.get("job_id") != job_id
                    ):
                        continue
                    if kind in ("unsubscribed", "error"):
                        raise WatchError("Job subscription refused")
                    if kind == "connection_ends":
                        break
                    if kind == "pong" and subscribed:
                        kind = "subscribed"
                    elif message.get("channel") != "jobs":
                        continue
                    if kind == "subscribed":
                        subscribed = True
                    if not subscribed or kind not in (
                        "subscribed",
                        "job.progress",
                        "job.ended",
                    ):
                        continue
                    if kind == "job.progress" and job is not None:
                        run, done, total = (
                            message["run"],
                            message["parts_done"],
                            message["part_count"],
                        )
                        if (
                            not all(type(n) is int for n in (run, done, total))
                            or not 0 <= done <= total
                        ):
                            raise WatchError("Invalid progress")
                        if run < job["run"] or (
                            run == job["run"] and done < job["parts_done"]
                        ):
                            continue
                        if run == job["run"]:
                            job = {
                                **job,
                                "status": "running",
                                "parts_done": done,
                                "part_count": total,
                            }
                        else:
                            job = get(job_id)
                    else:
                        job = get(job_id)
                    current = (
                        job["run"],
                        job["status"],
                        job["parts_done"],
                        job["part_count"],
                    )
                    if previous != current:
                        previous = current
                        failures = 0
                        yield job
                    if job["status"] not in t.ACTIVE_STATUSES:
                        return
        except (OSError, WebSocketException):
            pass
        except (ValueError, KeyError):
            raise WatchError("Invalid realtime response") from None
        failures += 1
        if failures > 5:
            raise WatchError("Realtime disconnected. Resume with the job ID.")
        time.sleep(0.25 * 2 ** (failures - 1))
