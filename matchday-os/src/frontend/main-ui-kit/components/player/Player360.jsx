import React, { useEffect, useMemo, useState } from "react";
import { Box, Button, Inline, SectionMessage, Select, Stack, Text } from "@forge/react";

import { apiRequest } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {Field, LoadingOrError, Panel, formatDate, normaliseError, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";

const PLAYERS_PATH = "/modules/squad-player-coordination/players";
const PROFILE_PATH = (id) =>
  `${PLAYERS_PATH}/${encodeURIComponent(id)}/profile`;

/**
 * Player360 is the dedicated single-player operating view. It
 * makes ONE call to the unified profile endpoint, which fans out
 * across every module that keys on the player - availability,
 * suspensions, selections, medical, contracts, performance,
 * training, welfare, relations, discipline and tactics - so the
 * screen no longer coordinates a growing list of separate
 * requests. Sections with no data simply render their empty
 * state; a module whose table is not migrated returns an empty
 * section rather than breaking the profile.
 */
export default function Player360({ initialPlayerId, roles = [] }) {
  const players = useApiList(PLAYERS_PATH, { pageSize: 200 });
  const [playerId, setPlayerId] = useState(initialPlayerId || "");

  // Keep the selection in sync when the parent opens a different
  // player (e.g. from the squad board).
  useEffect(() => {
    if (initialPlayerId) setPlayerId(initialPlayerId);
  }, [initialPlayerId]);

  const options = useMemo(
    () =>
      players.items.map((p) => ({
        label: `${safeText(p.fullName, 48)}${p.position ? ` · ${p.position}` : ""}`,
        value: p.id,
      })),
    [players.items],
  );

  return (
    <Stack space="space.200">
      <Panel
        title="Player 360"
        subtitle="Single-player profile across football, eligibility, medical, performance and contract data."
      >
        <Select
          options={[{ label: "Select a player…", value: "" }, ...options]}
          value={optionValue([{ label: "Select a player…", value: "" }, ...options], playerId)}
          onChange={(e) => setPlayerId((e?.value ?? ""))}
        />
        <LoadingOrError loading={players.loading} error={players.error} />
      </Panel>

      {playerId ? (
        <PlayerDetail playerId={playerId} />
      ) : (
        <Box xcss={softPanelStyles}>
          <Text color="color.text.subtle" size="small">
            Choose a player to load their full profile.
          </Text>
        </Box>
      )}
    </Stack>
  );
}

/** One labelled line inside a profile section row. */
function Line({ children, subtle }) {
  return (
    <Text size="small" color={subtle ? "color.text.subtle" : undefined}>
      {children}
    </Text>
  );
}

/**
 * Section descriptors map each aggregated section to its display
 * fields. Rows arrive as raw snake_case database records, so field
 * names below match the underlying columns.
 */
const SECTIONS = [
  {
    key: "availability",
    title: "Availability",
    subtitle: "Latest availability signals across modules.",
    empty: "No availability records for this player.",
    render: (r) => ({
      primary: `${r.availability_status ?? r.status ?? "unknown"} · ${safeText(r.source_module)}`,
      secondary: `effective ${formatDate(r.effective_from)}`,
      status: r.availability_status ?? r.status,
    }),
  },
  {
    key: "injuryAvailability",
    title: "Injury availability",
    subtitle: "Medical availability feed.",
    empty: "No injury-availability records.",
    render: (r) => ({
      primary: `${r.availability_status ?? r.status ?? "unknown"}`,
      secondary: formatDate(r.effective_from ?? r.created_at),
      status: r.availability_status ?? r.status,
    }),
  },
  {
    key: "suspensions",
    title: "Suspensions",
    subtitle: "Active and recent suspensions.",
    empty: "No suspensions on record.",
    render: (r) => ({
      primary: `${safeText(r.reason, 60)} · ${safeText(r.competition, 30)}`,
      secondary: `${r.matches_banned ?? "?"} match(es) banned · ${safeText(r.status)}`,
      status: r.status,
    }),
  },
  {
    key: "selections",
    title: "Selection history",
    subtitle: "Proposed and confirmed selections.",
    empty: "No selections recorded.",
    render: (r) => ({
      primary: `${r.selection_type || "selection"} · fixture ${safeText(r.fixture_id, 8)}`,
      secondary: formatDate(r.created_at),
      status: r.status,
    }),
  },
  {
    key: "matchdaySquads",
    title: "Matchday squads",
    subtitle: "Team-sheet selections and approval state.",
    empty: "No matchday squad records.",
    render: (r) => ({
      primary: `${r.role ? `${r.role} · ` : ""}${r.status ?? ""}`,
      secondary: `approval ${r.approval_status ?? "unknown"} · fixture ${safeText(r.fixture_id, 8)}`,
      status: r.approval_status ?? r.status,
    }),
  },
  {
    key: "injuries",
    title: "Injuries",
    subtitle: "Injury cases and return status.",
    empty: "No injury records.",
    render: (r) => ({
      primary: `${safeText(r.location, 40) || "Injury"}${r.classification_ref ? ` · ${safeText(r.classification_ref, 30)}` : ""}`,
      secondary: formatDate(r.occurred_on ?? r.created_at),
      status: r.status,
    }),
  },
  {
    key: "injuryClearances",
    title: "Medical clearances",
    subtitle: "Clinician clearance decisions.",
    empty: "No clearance records.",
    render: (r) => ({
      primary: `cleared ${formatDate(r.cleared_on)}`,
      secondary: formatDate(r.created_at),
      status: r.status,
    }),
  },
  {
    key: "medicalAppointments",
    title: "Medical appointments",
    subtitle: "Scheduled and past medical appointments.",
    empty: "No medical appointments.",
    render: (r) => ({
      primary: safeText(r.appointment_type, 60),
      secondary: formatDate(r.scheduled_at),
      status: r.status,
    }),
  },
  {
    key: "contracts",
    title: "Contracts",
    subtitle: "Playing contracts and their lifecycle.",
    empty: "No contract records.",
    render: (r) => ({
      primary: safeText(r.title, 60),
      secondary: `${formatDate(r.starts_on)} → ${formatDate(r.expires_on)}`,
      status: r.status,
    }),
  },
  {
    key: "registrations",
    title: "Registrations",
    subtitle: "Competition registration state.",
    empty: "No registration records.",
    render: (r) => ({
      primary: `${safeText(r.title, 50)}${r.competition ? ` · ${safeText(r.competition, 30)}` : ""}`,
      secondary: r.due_on ? `due ${formatDate(r.due_on)}` : undefined,
      status: r.status,
    }),
  },
  {
    key: "workPermits",
    title: "Work permits",
    subtitle: "Work-permit status and expiry.",
    empty: "No work-permit records.",
    render: (r) => ({
      primary: `${safeText(r.title, 50)}${r.permit_type ? ` · ${safeText(r.permit_type, 30)}` : ""}`,
      secondary: r.expires_on ? `expires ${formatDate(r.expires_on)}` : undefined,
      status: r.status,
    }),
  },
  {
    key: "loans",
    title: "Loans",
    subtitle: "Loan spells and status.",
    empty: "No loan records.",
    render: (r) => ({
      primary: `${safeText(r.title, 50)}${r.other_club ? ` · ${safeText(r.other_club, 30)}` : ""}`,
      secondary: `${formatDate(r.starts_on)} → ${formatDate(r.ends_on)}`,
      status: r.status,
    }),
  },
  {
    key: "transfers",
    title: "Transfers",
    subtitle: "Transfer activity.",
    empty: "No transfer records.",
    render: (r) => ({
      primary: `${safeText(r.title, 50)}${r.direction ? ` · ${safeText(r.direction, 20)}` : ""}`,
      secondary: r.other_club ? safeText(r.other_club, 40) : undefined,
      status: r.status,
    }),
  },
  {
    key: "fitnessResults",
    title: "Fitness testing",
    subtitle: "Recent fitness test results.",
    empty: "No fitness results.",
    render: (r) => ({
      primary: `result ${r.result_value ?? "—"}`,
      secondary: formatDate(r.created_at),
    }),
  },
  {
    key: "trainingLoads",
    title: "Training load",
    subtitle: "Recent workload records (sports science).",
    empty: "No training-load records.",
    render: (r) => ({
      primary: `${r.load_value ?? "—"}${r.load_unit ? ` ${r.load_unit}` : ""}`,
      secondary: formatDate(r.load_date ?? r.created_at),
    }),
  },
  {
    key: "matchSummaries",
    title: "Match performance",
    subtitle: "Per-match performance summaries.",
    empty: "No match summaries.",
    render: (r) => ({
      primary: r.summary_ref ? safeText(r.summary_ref, 60) : `fixture ${safeText(r.fixture_id, 8)}`,
      secondary: formatDate(r.created_at),
    }),
  },
  {
    key: "performanceObjectives",
    title: "Performance objectives",
    subtitle: "Sports-science objectives.",
    empty: "No performance objectives.",
    render: (r) => ({
      primary: safeText(r.title, 70),
      secondary: r.review_on ? `review ${formatDate(r.review_on)}` : undefined,
      status: r.status,
    }),
  },
  {
    key: "trainingAttendance",
    title: "Training attendance",
    subtitle: "Recent session attendance.",
    empty: "No attendance records.",
    render: (r) => ({
      primary: `session ${safeText(r.session_id, 8)}${r.note ? ` · ${safeText(r.note, 40)}` : ""}`,
      secondary: formatDate(r.created_at),
      status: r.status,
    }),
  },
  {
    key: "developmentObjectives",
    title: "Development objectives",
    subtitle: "Coaching development objectives.",
    empty: "No development objectives.",
    render: (r) => ({
      primary: safeText(r.objective, 70),
      secondary: r.review_on ? `review ${formatDate(r.review_on)}` : undefined,
      status: r.status,
    }),
  },
  {
    key: "welfareCheckIns",
    title: "Welfare check-ins",
    subtitle: "Player-welfare check-in schedule.",
    empty: "No welfare check-ins.",
    render: (r) => ({
      primary: formatDate(r.scheduled_at),
      status: r.status,
    }),
  },
  {
    key: "playerRelations",
    title: "Player relations",
    subtitle: "Meetings and support sessions.",
    empty: "No player-relations records.",
    render: (r) => ({
      primary: `${safeText(r.meeting_type, 50)}`,
      secondary: formatDate(r.scheduled_at),
      status: r.status,
    }),
  },
  {
    key: "disciplineIncidents",
    title: "Discipline",
    subtitle: "Conduct incidents and sanctions.",
    empty: "No discipline records.",
    render: (r) => ({
      primary: safeText(r.description, 70) || `incident ${safeText(r.id, 8)}`,
      secondary: formatDate(r.occurred_on ?? r.created_at),
      status: r.status,
    }),
  },
  {
    key: "tacticalRoles",
    title: "Tactical roles",
    subtitle: "Assigned tactical roles in game plans.",
    empty: "No tactical role assignments.",
    render: (r) => ({
      primary: `role ${safeText(r.role, 40)}`,
      secondary: `game plan ${safeText(r.game_plan_id, 8)}`,
    }),
  },
  {
    key: "memberships",
    title: "Squad memberships",
    subtitle: "Squad and age-group memberships.",
    empty: "No squad memberships.",
    render: (r) => ({
      primary: `squad ${safeText(r.squad_id, 8)}`,
      secondary: r.joined_on ? `joined ${formatDate(r.joined_on)}` : undefined,
      status: r.status,
    }),
  },
  {
    key: "emergencyContacts",
    title: "Emergency contacts",
    subtitle: "Registered emergency contacts.",
    empty: "No emergency contacts.",
    render: (r) => ({
      primary: `${safeText(r.contact_name, 50)}${r.relationship ? ` · ${safeText(r.relationship, 30)}` : ""}`,
      secondary: r.phone ? safeText(r.phone, 30) : undefined,
    }),
  },
  {
    key: "academyIdentity",
    title: "Academy profile",
    subtitle: "Youth-development identity record.",
    empty: "No academy record for this player.",
    render: (r) => ({
      primary: `${safeText(r.first_name)} ${safeText(r.last_name)}`,
      secondary: `joined ${formatDate(r.joined_at)}`,
      status: r.status,
    }),
  },
  {
    key: "academyTeams",
    title: "Academy teams",
    subtitle: "Youth team memberships.",
    empty: "No academy team memberships.",
    render: (r) => ({
      primary: `team ${safeText(r.team_id, 8)}${r.jersey_number ? ` · #${r.jersey_number}` : ""}`,
      secondary: `${safeText(r.role)} · joined ${formatDate(r.joined_at)}`,
      status: r.left_at ? "left" : "active",
    }),
  },
  {
    key: "academyTransitions",
    title: "Pathway transitions",
    subtitle: "Academy stage progression and promotion history.",
    empty: "No pathway transitions recorded.",
    render: (r) => ({
      primary: `${safeText(r.from_stage, 30)} → ${safeText(r.to_stage, 30)}`,
      secondary: formatDate(r.effective_date ?? r.created_at),
      status: r.status,
    }),
  },
  {
    key: "academyAssessments",
    title: "Academy assessments",
    subtitle: "Scouted ability assessments.",
    empty: "No assessments recorded.",
    render: (r) => ({
      primary: r.overall_score != null ? `score ${r.overall_score}` : "assessment",
      secondary: formatDate(r.assessment_date ?? r.created_at),
      status: r.status,
    }),
  },
  {
    key: "academyDevelopment",
    title: "Development goals",
    subtitle: "Academy development plan objectives.",
    empty: "No development goals recorded.",
    render: (r) => ({
      primary: `${safeText(r.title, 60)}${r.category ? ` · ${safeText(r.category, 30)}` : ""}`,
      secondary: `progress ${r.progress ?? 0}%${r.target_date ? ` · due ${formatDate(r.target_date)}` : ""}`,
      status: r.status,
    }),
  },
  {
    key: "academyAttendance",
    title: "Academy attendance",
    subtitle: "Recent training attendance.",
    empty: "No attendance records.",
    render: (r) => ({
      primary: `session ${safeText(r.session_id, 8)}`,
      secondary: formatDate(r.recorded_at),
      status: r.status,
    }),
  },
  {
    key: "recruitmentHistory",
    title: "Recruitment history",
    subtitle: "Recruitment targets linked to this player.",
    empty: "No linked recruitment targets.",
    render: (r) => ({
      primary: safeText(r.title, 60),
      secondary: [
        safeText(r.position, 30),
        safeText(r.current_club, 30),
      ]
        .filter(Boolean)
        .join(" · "),
      status: r.status,
    }),
  },
];

/**
 * Progressive-disclosure groups. Instead of rendering every panel
 * vertically, the profile shows one group at a time behind a compact
 * switcher. Order follows how a manager reviews a player: overview,
 * medical, performance, development, contract & eligibility, welfare
 * & discipline, then everything else under More. Permission-restricted
 * sections still show the backend's "restricted" note when opened.
 */
const PROFILE_GROUPS = [
  {
    id: "overview",
    label: "Overview",
    keys: ["availability", "injuryAvailability", "suspensions", "selections", "matchdaySquads", "memberships"],
  },
  {
    id: "medical",
    label: "Medical",
    keys: ["injuries", "injuryClearances", "medicalAppointments"],
  },
  {
    id: "performance",
    label: "Performance",
    keys: ["fitnessResults", "trainingLoads", "matchSummaries", "performanceObjectives"],
  },
  {
    id: "development",
    label: "Development",
    keys: ["developmentObjectives", "academyDevelopment", "trainingAttendance"],
  },
  {
    id: "contract",
    label: "Contract & Eligibility",
    keys: ["contracts", "registrations", "workPermits", "loans", "transfers"],
  },
  {
    id: "welfare",
    label: "Welfare & Discipline",
    keys: ["welfareCheckIns", "playerRelations", "disciplineIncidents"],
  },
  {
    id: "more",
    label: "More",
    keys: [
      "tacticalRoles",
      "emergencyContacts",
      "academyIdentity",
      "academyTeams",
      "academyTransitions",
      "academyAssessments",
      "academyAttendance",
      "recruitmentHistory",
    ],
  },
];

const SECTION_GROUP = new Map(
  PROFILE_GROUPS.flatMap((group) => group.keys.map((key) => [key, group.id])),
);

/**
 * Picks the most meaningful timestamp off a raw section row for the
 * unified timeline. Rows are snake_case database records; the first
 * present key wins, preferring event dates over audit timestamps.
 */
const TIMELINE_DATE_KEYS = [
  "occurred_on",
  "occurred_at",
  "assessment_date",
  "recorded_at",
  "decided_at",
  "cleared_on",
  "effective_date",
  "effective_from",
  "session_date",
  "target_date",
  "joined_at",
  "scheduled_at",
  "starts_at",
  "created_at",
];

function rowTimelineDate(row) {
  for (const key of TIMELINE_DATE_KEYS) {
    const value = row?.[key];
    if (typeof value === "string" && value.length >= 10) return value;
  }
  return null;
}

/**
 * Unified chronological timeline across every permitted section -
 * injuries, selections, contracts, academy transitions, attendance
 * and welfare events merged into one reverse-chronological feed.
 */
function TimelinePanel({ sections }) {
  const entries = useMemo(() => {
    const out = [];
    for (const section of SECTIONS) {
      for (const row of sections[section.key] ?? []) {
        const date = rowTimelineDate(row);
        if (!date) continue;
        const view = section.render(row);
        out.push({
          date,
          label: view.primary,
          section: section.title,
          status: view.status,
        });
      }
    }
    return out
      .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
      .slice(0, 15);
  }, [sections]);

  return (
    <Panel
      title="Timeline"
      subtitle="Recent activity across every module, newest first."
    >
      {entries.length === 0 ? (
        <Text color="color.text.subtle" size="small">
          No dated records yet.
        </Text>
      ) : (
        <Stack space="space.100">
          {entries.map((entry, index) => (
            <Box key={index} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center">
                <Stack space="space.050">
                  <Text size="small" weight="semibold">
                    {entry.label}
                  </Text>
                  <Line subtle>
                    {entry.section} · {formatDate(entry.date)}
                  </Line>
                </Stack>
                {entry.status ? <StatusBadge status={entry.status} /> : null}
              </Inline>
            </Box>
          ))}
        </Stack>
      )}
    </Panel>
  );
}

function SectionPanel({ section, rows, permitted }) {
  return (
    <Panel title={section.title} subtitle={section.subtitle}>
      {/* The backend omits sections the caller's permissions do not
          cover; show a restricted note instead of an empty panel so
          staff know the data exists but is not theirs to see. */}
      {permitted === false ? (
        <Text color="color.text.subtle" size="small">
          Restricted — you do not have access to this section.
        </Text>
      ) : rows.length === 0 ? (
        <Text color="color.text.subtle" size="small">
          {section.empty}
        </Text>
      ) : (
        <Stack space="space.100">
          {rows.slice(0, 8).map((row, index) => {
            const view = section.render(row);
            return (
              <Box key={row.id ?? index} xcss={softPanelStyles}>
                <Inline spread="space-between" alignBlock="center">
                  <Stack space="space.050">
                    <Text size="small" weight="semibold">
                      {view.primary}
                    </Text>
                    {view.secondary ? (
                      <Line subtle>{view.secondary}</Line>
                    ) : null}
                  </Stack>
                  {view.status ? <StatusBadge status={view.status} /> : null}
                </Inline>
              </Box>
            );
          })}
          {rows.length > 8 ? (
            <Text size="small" color="color.text.subtle">
              +{rows.length - 8} more record(s)
            </Text>
          ) : null}
        </Stack>
      )}
    </Panel>
  );
}

function PlayerDetail({ playerId }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [groupId, setGroupId] = useState("overview");

  useEffect(() => {
    let cancelled = false;
    setProfile(null);
    setLoadError("");
    setLoading(true);
    apiRequest(PROFILE_PATH(playerId))
      .then((payload) => {
        if (!cancelled) setProfile(payload?.data || null);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(normaliseError(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [playerId]);

  const sections = profile?.sections ?? {};
  const player = profile?.player;

  return (
    <Stack space="space.200">
      <Panel title="Profile">
        {loadError ? (
          <SectionMessage appearance="warning">{loadError}</SectionMessage>
        ) : !player ? (
          <Text color="color.text.subtle" size="small">
            {loading ? "Loading player…" : "Player profile unavailable."}
          </Text>
        ) : (
          <Inline shouldWrap space="space.300" alignBlock="start">
            <Field label="Name">
              <Text weight="semibold">{safeText(player.fullName)}</Text>
            </Field>
            <Field label="Position">
              <Text>{safeText(player.position)}</Text>
            </Field>
            <Field label="Squad number">
              <Text>{player.squadNumber ?? "—"}</Text>
            </Field>
            <Field label="Nationality">
              <Text>{safeText(player.nationality)}</Text>
            </Field>
            <Field label="Date of birth">
              <Text>{formatDate(player.dateOfBirth)}</Text>
            </Field>
            <Field label="Status">
              <StatusBadge status={player.status} />
            </Field>
          </Inline>
        )}
      </Panel>

      {groupId === "overview" ? <TimelinePanel sections={sections} /> : null}

      <Inline space="space.100" shouldWrap>
        {PROFILE_GROUPS.map((group) => (
          <Button
            key={group.id}
            appearance={group.id === groupId ? "primary" : "subtle"}
            onClick={() => setGroupId(group.id)}
          >
            {group.label}
          </Button>
        ))}
      </Inline>

      {SECTIONS.filter((section) => SECTION_GROUP.get(section.key) === groupId).map((section) => (
        <SectionPanel
          key={section.key}
          section={section}
          rows={sections[section.key] ?? []}
          permitted={profile == null ? true : section.key in sections}
        />
      ))}
    </Stack>
  );
}
