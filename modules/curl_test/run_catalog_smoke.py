#!/usr/bin/env python3
"""Run every parameter-free curl in endpoint-catalog.md and summarize HTTP statuses."""

from __future__ import annotations

import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

CATALOG = Path(__file__).with_name("endpoint-catalog.md")
RESULTS = Path("/tmp/matchday_catalog_results.tsv")
BASE = "http://localhost:4000/modules"
CLUB = "11111111-1111-4111-8111-111111111111"
TOKEN = "dev-token"
MARKER = "__CATALOG_HTTP_CODE__"

PRELUDE = f"""
B='{BASE}'
H=(-H 'Authorization: Bearer {TOKEN}' -H 'x-club-id: {CLUB}' -H 'Content-Type: application/json')
curl() {{
  local out code
  out=$(command curl "$@" -w '\\n%{{http_code}}')
  code=${{out##*$'\\n'}}
  printf '%s\\n{MARKER}%s' "${{out%$'\\n'*}}" "$code"
}}
eval "$1"
"""

URL_RE = re.compile(r"\$B/([^\s]+)")


def parameter_free_curl_lines() -> list[tuple[int, str]]:
    lines = []
    for number, line in enumerate(CATALOG.read_text().splitlines(), 1):
        line = line.strip()
        if not line.startswith("curl "):
            continue
        match = URL_RE.search(line)
        if not match:
            continue
        path = match.group(1)
        if ":" in path:
            continue
        lines.append((number, line))
    return lines


def run_line(number: int, line: str) -> tuple[int, str, str]:
    try:
        proc = subprocess.run(
            ["bash", "-c", PRELUDE, "catalog-smoke", line],
            text=True,
            capture_output=True,
            timeout=30,
        )
    except subprocess.TimeoutExpired:
        return 0, "timeout", ""

    output = proc.stdout
    marker_at = output.rfind(f"\n{MARKER}")
    if marker_at == -1:
        detail = (proc.stderr or output or "no response").strip().replace("\t", " ").replace("\n", " ")
        return -1, "harness", detail[:500]

    body = output[:marker_at]
    code_text = output[marker_at + len(MARKER) + 1 :].strip().splitlines()[0] if output[marker_at + len(MARKER) + 1 :].strip() else "000"
    try:
        code = int(code_text)
    except ValueError:
        code = 0
    detail = ""
    if code >= 400 or code == 0:
        detail = body.strip().replace("\t", " ").replace("\n", " ")[:500]
    return code, "", detail


def main() -> int:
    calls = parameter_free_curl_lines()
    results = []
    counts: Counter[int] = Counter()

    with RESULTS.open("w") as fh:
        fh.write("line\tstatus\tdetail\tcurl\n")
        for index, (number, line) in enumerate(calls, 1):
            code, kind, detail = run_line(number, line)
            status = str(code) if code else kind
            counts[code] += 1
            results.append((number, status, line))
            fh.write(f"{number}\t{status}\t{detail}\t{line}\n")
            if index % 50 == 0 or index == len(calls):
                print(f"progress {index}/{len(calls)}", file=sys.stderr)

    print(f"ran={len(calls)}")
    for code, count in sorted(counts.items(), key=lambda item: (item[0] == 0, item[0])):
        print(f"status {code}: {count}")

    failures = [(number, status, line) for number, status, line in results if not status.isdigit() or int(status) >= 400]
    print(f"failures={len(failures)}")
    for number, status, line in failures[:80]:
        print(f"FAIL line={number} status={status} {line}")
    if len(failures) > 80:
        print(f"... {len(failures) - 80} more failures in {RESULTS}")
    print(f"results={RESULTS}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
