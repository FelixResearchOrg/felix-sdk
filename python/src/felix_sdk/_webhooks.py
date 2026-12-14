"""Verify incoming Felix events without a client or an API token."""

import base64
import hmac
import json
import re
import time
from collections.abc import Mapping
from datetime import datetime
from typing import TypedDict

from .types import ENDED_OUTCOMES, PROGRESS_PERCENTS, WebhookEvent


class WebhookError(ValueError):
    """Invalid, unauthenticated or stale delivery."""


class Delivery(TypedDict):
    """The stable delivery ID is the receiver's deduplication key."""

    id: str
    event: WebhookEvent


def verify_webhook(body: bytes, headers: Mapping[str, str], secret: str) -> Delivery:
    """Authenticate the exact bytes with a five-minute replay window before decoding."""
    h = {k.lower(): v for k, v in headers.items()}
    try:
        event_id = h["webhook-id"]
        timestamp = h["webhook-timestamp"]
        if (
            not re.fullmatch(r"[A-Za-z0-9_-]+", event_id)
            or not re.fullmatch(r"[0-9]+", timestamp)
            or abs(int(time.time()) - int(timestamp)) > 300
            or not secret.startswith("whsec_")
        ):
            raise ValueError
        key = base64.b64decode(secret[6:], validate=True)
        if not 24 <= len(key) <= 64:
            raise ValueError
        mac = hmac.new(key, f"{event_id}.{timestamp}.".encode(), "sha256")
        mac.update(body)
        expected = "v1," + base64.b64encode(mac.digest()).decode()
        if not any(
            hmac.compare_digest(expected, s) for s in h["webhook-signature"].split()
        ):
            raise ValueError
        event = json.loads(body.decode())
        datetime.fromisoformat(event["timestamp"])
        data = event["data"]
        if not isinstance(data["job_id"], str) or not data["job_id"]:
            raise ValueError
        if (
            event["type"] == "job.progress" and data["percent"] in PROGRESS_PERCENTS
        ) or (event["type"] == "job.ended" and data["outcome"] in ENDED_OUTCOMES):
            return {"id": event_id, "event": event}
    except (ValueError, KeyError, TypeError, UnicodeError, RecursionError):
        pass
    raise WebhookError("Invalid or expired Felix webhook")
