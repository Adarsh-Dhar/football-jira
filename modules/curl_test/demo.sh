#!/usr/bin/env bash
# MATCHDAY OS - end-to-end curl demo. Needs: curl, jq, server on :4000 with dev-auth enabled.
# Usage: ./demo.sh            (BASE/TOKEN/CLUB overridable via env)
set -u
BASE=${BASE:-http://localhost:4000/modules}
TOKEN=${TOKEN:-dev-token}
CLUB=${CLUB:-11111111-1111-4111-8111-111111111111}
RUN=$(date +%s)

api() {  # api METHOD module path [json]  -> prints body, last line = HTTP code
  local m=$1 mod=$2 p=$3 d=${4:-}
  curl -s -w '\n%{http_code}' -X "$m" "$BASE/$mod$p" \
    -H "Authorization: Bearer $TOKEN" -H "x-club-id: $CLUB" \
    -H "Content-Type: application/json" -H "Idempotency-Key: demo-$RUN-$RANDOM$RANDOM" \
    ${d:+-d "$d"}
}
id() {   # id METHOD module path json -> echoes created id, logs step to stderr
  local out code body
  out=$(api "$@"); code=${out##*$'\n'}; body=${out%$'\n'*}
  printf '  %-6s %-28s %s %s\n' "$1" "$3" "$code" "$(echo "$body" | jq -c '.error // empty' 2>/dev/null)" >&2
  echo "$body" | jq -r '.data.id // empty'
}
step() { printf '\n== %s\n' "$*" >&2; }

PLAYER=22222222-2222-4222-8222-222222222201   # demo player uuid (no FK to a players table is enforced)
STAFF=22222222-2222-4222-8222-222222222301

step "1. SQUAD: create player + squad, add membership"
P=$(id POST squad-player-coordination /players '{"fullName":"Marcus Rashford Jr"}')
S=$(id POST squad-player-coordination /squads "{\"name\":\"First Team $RUN\",\"season\":\"2026/27\"}")
id POST squad-player-coordination /memberships "{\"squadId\":\"$S\",\"playerId\":\"$P\"}" >/dev/null
P=${P:-$PLAYER}

step "2. FIXTURES: competition, matchweek, fixture, kickoff change"
id POST fixture-matchweek-manager /competitions '{"name":"Premier League","season":"2026/27"}' >/dev/null
MW=$(id POST fixture-matchweek-manager /matchweeks '{"label":"Matchweek 18","startsOn":"2026-12-12","endsOn":"2026-12-14"}')
FX=$(id POST fixture-matchweek-manager /fixtures '{"opponent":"Arsenal","kickoffAt":"2026-12-13T16:30:00Z"}')
id POST fixture-matchweek-manager /matchweek-tasks "{\"matchweekId\":\"$MW\",\"title\":\"Confirm travel + kit\"}" >/dev/null
id POST fixture-matchweek-manager /kickoff-changes "{\"fixtureId\":\"$FX\",\"newKickoff\":\"2026-12-13T14:00:00Z\"}" >/dev/null

step "3. INJURY: report -> assess -> treat -> rehab -> restrict -> availability -> RTT -> clearance"
INJ=$(id POST injury-management-rehabilitation /injuries "{\"playerId\":\"$P\",\"occurredOn\":\"2026-12-08\",\"location\":\"Training ground, pitch 2\",\"classificationRef\":\"ANKLE-SPRAIN-G2\"}")
id POST injury-management-rehabilitation /assessments "{\"injuryId\":\"$INJ\",\"scheduledAt\":\"2026-12-09T09:00:00Z\"}" >/dev/null
id POST injury-management-rehabilitation /treatment-plans "{\"injuryId\":\"$INJ\"}" >/dev/null
RP=$(id POST injury-management-rehabilitation /rehab-plans "{\"injuryId\":\"$INJ\",\"title\":\"Ankle stability programme\"}")
id POST injury-management-rehabilitation /rehab-sessions "{\"rehabPlanId\":\"$RP\",\"scheduledAt\":\"2026-12-10T10:00:00Z\"}" >/dev/null
id POST injury-management-rehabilitation /milestones "{\"injuryId\":\"$INJ\",\"title\":\"Full weight-bearing\"}" >/dev/null
id POST injury-management-rehabilitation /training-restrictions "{\"playerId\":\"$P\",\"permittedActivity\":\"Pool + bike only\"}" >/dev/null
id POST injury-management-rehabilitation /availability "{\"playerId\":\"$P\",\"availabilityStatus\":\"unavailable\"}" >/dev/null
id POST injury-management-rehabilitation /staff-assignments "{\"injuryId\":\"$INJ\",\"staffId\":\"$STAFF\"}" >/dev/null
id POST injury-management-rehabilitation /return-to-training "{\"injuryId\":\"$INJ\",\"stage\":\"non-contact\"}" >/dev/null
CL=$(id POST injury-management-rehabilitation /clearances "{\"injuryId\":\"$INJ\",\"playerId\":\"$P\"}")
id POST injury-management-rehabilitation "/clearances/$CL/approve" >/dev/null
id PATCH injury-management-rehabilitation "/injuries/$INJ" '{"status":"rehabilitating"}' >/dev/null

step "4. SUSPENSION: rule, yellow cards, ban, eligibility check, squad alert, appeal"
id POST suspension-player-eligibility-management /threshold-rules "{\"competition\":\"Premier League\",\"ruleVersion\":\"v$RUN\"}" >/dev/null
id POST suspension-player-eligibility-management /card-events "{\"playerId\":\"$P\",\"competition\":\"Premier League\",\"cardType\":\"yellow\",\"occurredOn\":\"2026-12-06\"}" >/dev/null
SU=$(id POST suspension-player-eligibility-management /suspensions "{\"playerId\":\"$P\",\"competition\":\"Premier League\",\"reason\":\"5 yellow cards\",\"matchesBanned\":1}")
id POST suspension-player-eligibility-management /suspension-matches "{\"suspensionId\":\"$SU\",\"fixtureId\":\"$FX\"}" >/dev/null
id POST suspension-player-eligibility-management /eligibility-checks "{\"fixtureId\":\"$FX\",\"playerId\":\"$P\"}" >/dev/null
id POST suspension-player-eligibility-management /squad-alerts "{\"fixtureId\":\"$FX\",\"playerId\":\"$P\",\"alertType\":\"ineligible_selected\"}" >/dev/null
id POST suspension-player-eligibility-management /appeals "{\"suspensionId\":\"$SU\"}" >/dev/null

step "5. DISCIPLINE: category -> policy -> incident -> sanction -> approve -> notify"
CAT=$(id POST player-discipline-fines-behaviour-management /categories '{"name":"Late to training","categoryGroup":"attendance"}')
POL=$(id POST player-discipline-fines-behaviour-management /policies '{"title":"Punctuality policy","version":"v1"}')
id POST player-discipline-fines-behaviour-management "/policies/$POL/approve" >/dev/null
IN=$(id POST player-discipline-fines-behaviour-management /incidents "{\"playerId\":\"$P\",\"categoryId\":\"$CAT\",\"occurredOn\":\"2026-12-09\"}")
SA=$(id POST player-discipline-fines-behaviour-management /sanctions "{\"incidentId\":\"$IN\",\"sanctionType\":\"fine\"}")
id POST player-discipline-fines-behaviour-management "/sanctions/$SA/approve" >/dev/null
id POST player-discipline-fines-behaviour-management /sanction-notifications "{\"sanctionId\":\"$SA\"}" >/dev/null
id POST player-discipline-fines-behaviour-management /fine-fund-entries '{"entryType":"collection","amount":500}' >/dev/null

step "6. TEAM CULTURE: dinner plan + RSVP + expense"
EV=$(id POST team-culture-social-activities-team-bonding /events '{"title":"Pre-derby team dinner","eventType":"team_dinner","startsAt":"2026-12-12T19:00:00Z","venue":"Rudys Pizza, Manchester"}')
EV=${EV:-$PLAYER}
id POST team-culture-social-activities-team-bonding /dinner-plans "{\"eventId\":\"$EV\",\"restaurant\":\"Rudy's Pizza, Manchester\"}" >/dev/null
id POST team-culture-social-activities-team-bonding /rsvps "{\"eventId\":\"$EV\",\"personId\":\"$P\"}" >/dev/null
id POST team-culture-social-activities-team-bonding /expenses "{\"eventId\":\"$EV\",\"description\":\"Dinner for 30\",\"amount\":1800}" >/dev/null

step "7. FINANCE: budget + purchase request + supplier"
id POST finance-budgets-club-expenditure /budgets '{"name":"Travel 2026/27","fiscalYear":"2026/27","amount":250000}' >/dev/null
id POST finance-budgets-club-expenditure /suppliers '{"name":"Northern Coaches Ltd"}' >/dev/null
id POST finance-budgets-club-expenditure /purchase-requests '{"title":"Away-day coach hire","amount":4200}' >/dev/null

step "8. CONTRACTS: contract + agent + transfer window"
id POST contracts-transfers-registration /contracts '{"title":"Rashford Jr - 4yr senior deal"}' >/dev/null
id POST contracts-transfers-registration /agents '{"title":"Agent: J. Smith (FA licensed)"}' >/dev/null
id POST contracts-transfers-registration /transfer-windows '{"title":"Winter window 2027"}' >/dev/null

step "9. READ BACK"
for r in "injury-management-rehabilitation /injuries" "suspension-player-eligibility-management /suspensions" \
         "player-discipline-fines-behaviour-management /sanctions" "fixture-matchweek-manager /fixtures"; do
  set -- $r; printf '  GET %-55s ' "$1$2"; api GET "$1" "$2" | head -1 | jq -c '{total:.meta.total}'
done
