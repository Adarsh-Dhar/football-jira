#!/usr/bin/env bash
# Full job test: seed via API -> run all jobs -> age data -> run all jobs -> coverage table.
# Needs: server on :4000 with dev-auth + dev-jobs (patch), node 22, jq, and psql access as owner.
#   PSQL="docker compose -f ../docker-compose.yml exec -T db psql -U matchday_owner -d matchday" ./test-jobs.sh
set -eu
PSQL=${PSQL:-psql -d matchday}; D=$(dirname "$0")
echo "[1/4] seeding via API";            bash "$D/demo.sh" >/dev/null
echo "[2/4] run all jobs (seeded data)"; node "$D/jobs-report.mjs" /tmp/jobs_pass1.tsv
echo "[3/4] aging data 45 days";         $PSQL -v days=45 -f - < "$D/age-data.sql" 2>&1 | grep -E "NOTICE|ERROR" || true
echo "[4/4] run all jobs (aged data)";   node "$D/jobs-report.mjs" /tmp/jobs_pass2.tsv
python3 - <<'PY'
def load(f): return {(x[0],x[1]):x for x in (l.rstrip('\n').split('\t') for l in open(f))}
a,b=load('/tmp/jobs_pass1.tsv'),load('/tmp/jobs_pass2.tsv')
f1={k for k,v in a.items() if int(v[3])>0}; f2={k for k,v in b.items() if int(v[3])>0}
print(f"jobs={len(a)} failed={sum(v[2]!='success' for v in b.values())} fired_seeded={len(f1)} fired_after_aging={len(f2-f1)} never={len(a)-len(f1|f2)}")
PY
