#!/usr/bin/env python3
"""Run EVERY curl in endpoint-catalog.md (all ~1618) against the
local server and write a markdown report.

Parameterized routes (:id, :playerId, ...) are substituted with
real UUIDs harvested from earlier responses in the same run.
Non-id params (:category) get sane literal values.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
import time
from collections import defaultdict
from pathlib import Path

CATALOG = Path(__file__).with_name("endpoint-catalog.md")
TSV = Path("/tmp/matchday_full_catalog_results.tsv")
REPORT = Path(__file__).with_name("CATALOG_RESULTS.md")
BASE = "http://localhost:4000/modules"
CLUB = "11111111-1111-4111-8111-111111111111"
TOKEN = "dev-token"
MARKER = "__CATALOG_HTTP_CODE__"
PLACEHOLDER_UUID = "22222222-2222-4222-8222-222222222201"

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

URL_TOKEN_RE = re.compile(r"\$B/[^\s'\"]+")
PARAM_RE = re.compile(r":([a-zA-Z][a-zA-Z0-9]*)")
UUID_RE = re.compile(
    r'"id"\s*:\s*"([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})"'
)
UUID_VAL_RE = re.compile(
    r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$"
)
BODY_RE = re.compile(r"(-d\s+')([^']*)(')")
ID_IN_BODY_RE = re.compile(
    r'"([a-zA-Z_]*[Ii]d)"\s*:\s*"([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})"'
)

VALUE_PARAMS = {
    "category": "technical",
    "status": "active",
    "decision": "approved",
    "stage": "training",
    "cardType": "yellow",
    "availabilityStatus": "available",
}


def catalog_lines() -> list[tuple[int, str]]:
    out = []
    for n, line in enumerate(CATALOG.read_text().splitlines(), 1):
        line = line.strip()
        if line.startswith("curl "):
            out.append((n, line))
    return out


def url_of(line: str) -> str:
    m = URL_TOKEN_RE.search(line)
    return m.group(0) if m else ""


def has_params(line: str) -> bool:
    url = url_of(line)
    return bool(PARAM_RE.search(url))


def module_of(line: str) -> str:
    url = url_of(line)
    parts = url.split("/")
    # $B/<module>/...
    return parts[1] if len(parts) > 1 else "?"


def api_path(line: str) -> str:
    """Full API path after $B, params stripped for display."""
    url = url_of(line).replace("$B/", "", 1)
    return "/" + url


def run_line(line: str, timeout: int = 40) -> tuple[int, str]:
    try:
        proc = subprocess.run(
            ["bash", "-c", PRELUDE, "catalog-full", line],
            text=True,
            capture_output=True,
            timeout=timeout,
        )
    except subprocess.TimeoutExpired:
        return 0, "timeout"
    out = proc.stdout
    marker_at = out.rfind(f"\n{MARKER}")
    if marker_at == -1:
        detail = (proc.stderr or out or "no response").strip()
        return -1, detail[:300].replace("\t", " ").replace("\n", " ")
    body = out[:marker_at]
    code_text = (
        out[marker_at + len(MARKER) + 1 :].strip().splitlines() or ["000"]
    )[0]
    try:
        code = int(code_text)
    except ValueError:
        code = 0
    return code, body


class IdPools:
    """module -> resource -> [uuid]; module -> [uuid]."""

    def __init__(self) -> None:
        self.by_resource: dict[str, dict[str, list[str]]] = defaultdict(
            lambda: defaultdict(list)
        )
        self.by_module: dict[str, list[str]] = defaultdict(list)
        self.global_pool: list[str] = []

    @staticmethod
    def _resource_key(line: str) -> str:
        """Last non-param path segment = resource name."""
        url = url_of(line).replace("$B/", "", 1)
        segs = [s for s in url.split("/") if s and not s.startswith(":")]
        # drop module segment
        return segs[-1] if len(segs) > 1 else (segs[0] if segs else "?")

    def harvest(self, line: str, body: str, code: int) -> None:
        if code < 200 or code >= 300 or not body:
            return
        module = module_of(line)
        resource = self._resource_key(line)
        ids: list[str] = []
        # ids of top-level data items -> resource pool
        try:
            payload = json.loads(body)
            data = payload.get("data") if isinstance(payload, dict) else None
            items = data if isinstance(data, list) else [data]
            for item in items:
                if isinstance(item, dict) and isinstance(
                    item.get("id"), str
                ):
                    ids.append(item["id"])
        except Exception:
            pass
        # every uuid-ish id anywhere -> module pool
        all_ids = UUID_RE.findall(body)
        seen_r = self.by_resource[module][resource]
        for i in ids:
            if i not in seen_r:
                seen_r.append(i)
        seen_m = self.by_module[module]
        for i in all_ids:
            if i not in seen_m:
                seen_m.append(i)
            if i not in self.global_pool:
                self.global_pool.append(i)

    @staticmethod
    def _words_for(param: str, prev_seg: str) -> list[str]:
        words: list[str] = []
        if param == "id":
            words.append(prev_seg)
        elif param.endswith("Id") and len(param) > 2:
            words.append(param[:-2])
        # The preceding path segment usually names the resource
        # (e.g. /contracts/:agreementId -> "contracts"), which covers
        # params whose name differs from the resource segment.
        if prev_seg and prev_seg.lower() not in {w.lower() for w in words}:
            words.append(prev_seg)
        return words

    def resolve(self, param: str, prev_seg: str, module: str) -> str | None:
        """Return substitution value or None to leave literal."""
        if param in VALUE_PARAMS:
            return VALUE_PARAMS[param]
        for word in self._words_for(param, prev_seg):
            word = word.lower()
            if not word:
                continue
            # exact/substring resource match in same module
            for res, ids in self.by_resource[module].items():
                rl = res.lower()
                if not ids:
                    continue
                variants = {word, word + "s", word + "es"}
                if word.endswith("y"):
                    variants.add(word[:-1] + "ies")
                if word.endswith("s"):
                    variants.add(word[:-1])
                for v in variants:
                    if v and (v in rl or rl in v or (len(v) >= 5 and v[:5] in rl)):
                        return ids[0]
            # prefix fallback: first 5 chars
            for res, ids in self.by_resource[module].items():
                rl = res.lower()
                if ids and len(word) >= 5 and word[:5] in rl:
                    return ids[0]
        # module pool, then global
        if self.by_module[module]:
            return self.by_module[module][0]
        if self.global_pool:
            return self.global_pool[0]
        return PLACEHOLDER_UUID


def substitute(line: str, pools: IdPools) -> str:
    module = module_of(line)

    def repl(m: re.Match[str]) -> str:
        token = m.group(0)
        segs = token.split("/")
        # find params with their preceding segment
        out = []
        prev = ""
        for s in segs:
            pm = PARAM_RE.fullmatch(s)
            if pm:
                param = pm.group(1)
                val = pools.resolve(param, prev, module)
                out.append(val if val is not None else s)
            else:
                out.append(s)
                if not s.startswith("$"):
                    prev = s
        return "/".join(out)

    return URL_TOKEN_RE.sub(repl, line, count=1)


def substitute_body(line: str, pools: IdPools) -> str:
    """Replace placeholder ids inside `-d '{...}'` JSON bodies with
    UUIDs harvested from earlier responses, so POST/PATCH bodies
    reference real records instead of "demo playerId" strings."""
    module = module_of(line)
    m = BODY_RE.search(line)
    if not m:
        return line
    try:
        payload = json.loads(m.group(2))
    except Exception:
        return line

    changed = False

    def fix_value(value: str, key: str) -> str:
        nonlocal changed
        looks_like_id = (
            key.lower().endswith("id")
            or value == PLACEHOLDER_UUID
            or bool(UUID_VAL_RE.fullmatch(value))
        )
        if not looks_like_id:
            return value
        if not (
            value.startswith("demo")
            or value == PLACEHOLDER_UUID
            or UUID_VAL_RE.fullmatch(value)
        ):
            return value
        rep = pools.resolve(key, "", module)
        if rep and rep != value:
            changed = True
            return rep
        return value

    def walk(node: object, key: str = "") -> object:
        if isinstance(node, dict):
            return {k: walk(v, str(k)) for k, v in node.items()}
        if isinstance(node, list):
            return [walk(v, key) for v in node]
        if isinstance(node, str):
            return fix_value(node, key)
        return node

    new_payload = walk(payload)
    if not changed:
        return line
    return (
        line[: m.start(2)]
        + json.dumps(new_payload, separators=(",", ":"))
        + line[m.end(2) :]
    )


def path_for_report(line: str) -> str:
    return api_path(line)


def main() -> int:
    lines = catalog_lines()
    pools = IdPools()
    results: list[tuple[int, str, str, str, str]] = []  # line,status,method,path,detail

    parameterized = [(n, l) for n, l in lines if has_params(l)]
    plain = [(n, l) for n, l in lines if not has_params(l)]

    total = len(lines)
    done = 0

    def record(number: int, line: str, code: int, body: str) -> None:
        nonlocal done
        done += 1
        method = (
            re.search(r"-X\s+(\w+)", line).group(1)
            if re.search(r"-X\s+(\w+)", line)
            else "GET"
        )
        detail = ""
        if code >= 400 or code < 200:
            detail = body.strip().replace("\t", " ").replace("\n", " ")[:220]
        results.append((number, str(code) if code else "ERR", method, path_for_report(line), detail))
        pools.harvest(line, body, code)
        if done % 100 == 0 or done == total:
            print(f"progress {done}/{total}", file=sys.stderr)

    # Pass A: parameter-free endpoints (also harvests ids)
    for number, line in plain:
        code, body = run_line(substitute_body(line, pools))
        record(number, line, code, body)

    # Pass B: parameterized endpoints with substituted ids
    for number, line in parameterized:
        sub = substitute(line, pools)
        code, body = run_line(substitute_body(sub, pools))
        # record original catalog path for readability
        record(number, line, code, body)

    # TSV
    with TSV.open("w") as fh:
        fh.write("line\tstatus\tmethod\tpath\tdetail\n")
        for r in results:
            fh.write("\t".join(str(x) for x in r) + "\n")

    # Report
    from collections import Counter

    counts = Counter(r[1] for r in results)
    ok = sum(c for s, c in counts.items() if s.isdigit() and int(s) < 400)
    fail = total - ok

    by_module: dict[str, list[tuple[int, str, str, str, str]]] = defaultdict(list)
    for r in results:
        mod = path_for_report_from_result(r[3])
        by_module[mod].append(r)

    lines_out = []
    lines_out.append("# Full Endpoint Catalog — Curl Results")
    lines_out.append("")
    lines_out.append(f"- Generated: {time.strftime('%Y-%m-%d %H:%M:%S')}")
    lines_out.append(f"- Server: `{BASE}` (dev-auth token, demo club)")
    lines_out.append(f"- Requests run: **{total}** "
                     f"({len(plain)} parameter-free, {len(parameterized)} parameterized)")
    lines_out.append(f"- 2xx/3xx: **{ok}** | non-2xx: **{fail}**")
    lines_out.append("")
    lines_out.append("## Status distribution")
    lines_out.append("")
    lines_out.append("| Status | Count |")
    lines_out.append("|---|---|")
    for code, c in sorted(counts.items(), key=lambda kv: (kv[0] == "ERR", kv[0])):
        lines_out.append(f"| {code} | {c} |")
    lines_out.append("")
    lines_out.append("## Per-module summary")
    lines_out.append("")
    lines_out.append("| Module | Total | OK | 4xx | 5xx/ERR |")
    lines_out.append("|---|---|---|---|---|")
    for mod in sorted(by_module):
        rs = by_module[mod]
        o = sum(1 for r in rs if r[1].isdigit() and int(r[1]) < 400)
        c4 = sum(1 for r in rs if r[1].isdigit() and 400 <= int(r[1]) < 500)
        c5 = len(rs) - o - c4
        lines_out.append(f"| {mod} | {len(rs)} | {o} | {c4} | {c5} |")
    lines_out.append("")
    lines_out.append("## All routes")
    lines_out.append("")
    for mod in sorted(by_module):
        lines_out.append(f"### {mod}")
        lines_out.append("")
        lines_out.append("| # | Method | Path | Status | Detail |")
        lines_out.append("|---|---|---|---|---|")
        for r in sorted(by_module[mod], key=lambda x: x[0]):
            detail = r[4].replace("|", "\\|") if r[4] else ""
            lines_out.append(
                f"| {r[0]} | {r[2]} | `{r[3]}` | {r[1]} | {detail} |"
            )
        lines_out.append("")

    REPORT.write_text("\n".join(lines_out))

    print(f"ran={total} ok={ok} fail={fail}")
    print(f"report={REPORT}")
    print(f"tsv={TSV}")
    for code, c in sorted(counts.items(), key=lambda kv: (kv[0] == "ERR", kv[0])):
        print(f"status {code}: {c}")
    return 0


def path_for_report_from_result(path: str) -> str:
    seg = path.strip("/").split("/")
    return seg[0] if seg and seg[0] else "?"


if __name__ == "__main__":
    raise SystemExit(main())
