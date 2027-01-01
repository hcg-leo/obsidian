import json
import re
import sys
import time
from pathlib import Path

CHATS = Path("dashboard/chat.log")

data = json.loads(sys.stdin.buffer.read())
session = data["session_id"]
skill = re.match(r"\s*\[?\$(quiz|mark|transcribe)\b(?:\]\([^)]*\))?(.*)", data["prompt"])
lines = CHATS.read_text("utf-8").splitlines() if CHATS.exists() else []
if skill:
    what = " ".join(re.sub("[,·]", " ", skill[1] + skill[2]).split())
else:
    what = next((line.split("\t")[2] for line in reversed(lines) if line.split("\t")[1] == session), None)
if what:
    CHATS.parent.mkdir(exist_ok=True)
    lines = [*lines[-199:], f"{int(time.time() * 1000)}\t{session}\t{what}"]
    CHATS.write_text("\n".join(lines) + "\n", "utf-8")
