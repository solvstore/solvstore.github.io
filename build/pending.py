"""Reads the answer from publish_pending and writes it to GITHUB_OUTPUT."""
import json
import os

raw = ""
try:
    raw = open("/tmp/pending.json", encoding="utf-8").read().strip()
except OSError:
    raw = ""

try:
    data = json.loads(raw) if raw else None
except Exception:
    data = None
if isinstance(data, list):
    data = data[0] if data else None
data = data or {}

request_id = str(data.get("id") or "")
status = str(data.get("status") or "")
pending = "true" if request_id and status != "running" else "false"

lines = [
    "request_id=" + request_id,
    "reason=" + str(data.get("reason") or "requested publish"),
    "pending=" + pending,
]
target = os.environ.get("GITHUB_OUTPUT")
if target:
    with open(target, "a", encoding="utf-8") as handle:
        handle.write("\n".join(lines) + "\n")
print("\n".join(lines))
