/**
 * Demo harness for academy-youth-development.
 *
 * Mounts the real module router with demo identity,
 * authorization, club-access, player/guardian scoping,
 * consent, audit and upload providers, then exercises every
 * registered route plus the middleware negative paths.
 *
 * All controllers are currently `pending` stubs, so a fully
 * authorized + valid request is expected to return 501.
 * Anything else (2xx/4xx/5xx unexpected) is a failure.
 *
 * Run:  npx tsx tests/integration/route-middleware.demo.ts
 */
import express from "express";

import academyRouter from "../../index.ts";
import { FakeSqlClient } from "../unit/fake-sql-client.ts";
import { closeDatabase, configureDatabase } from "../../database/index.ts";
import {
  configureAuthentication,
  configureAuthorization,
  configureAuditWriter,
  configureClubAccess,
  configureConsentService,
  configureGuardianAccess,
  configurePlayerAccess,
} from "../../middleware/index.ts";
import type { AuditRecord } from "../../middleware/index.ts";
import { ACADEMY_PERMISSIONS } from "../../policies/permissions.ts";

const BASE_PATH = "/modules/academy-youth-development";

// ------------------------------------------------------------------
// Demo data
// ------------------------------------------------------------------
const IDS = {
  playerId: "player-001",
  playerId2: "player-002",
  unknownPlayerId: "player-999",
  guardianId: "guardian-001",
  teamId: "team-u12",
  coachId: "coach-001",
  sessionId: "session-001",
  planId: "plan-001",
  goalId: "goal-001",
  assessmentId: "assess-001",
  templateId: "tmpl-001",
  trialId: "trial-001",
  registrationId: "reg-001",
  agreementId: "agr-001",
  pathwayId: "path-001",
  stageId: "stage-001",
  transitionId: "trans-001",
  caseId: "case-001",
  documentId: "doc-001",
  eventId: "event-001",
  participantId: "part-001",
  consentId: "consent-001",
  attendanceId: "att-001",
  qualificationId: "qual-001",
} as const;

const CLUB = "11111111-1111-4111-8111-111111111111";
const OTHER_CLUB = "22222222-2222-4222-8222-222222222222";

const KNOWN_PLAYER_IDS = new Set([
  IDS.playerId,
  IDS.playerId2,
]);

const TOKENS: Record<
  string,
  {
    userId: string;
    clubId?: string;
    clubIds?: string[];
    permissions?: string[];
    guardianId?: string;
    playerIds?: string[];
  }
> = {
  "token-admin": {
    userId: "user-admin",
    clubId: CLUB,
    permissions: [...ACADEMY_PERMISSIONS, "academy.all-clubs"],
  },
  "token-admin-2": {
    userId: "user-admin-2",
    clubId: CLUB,
    permissions: [...ACADEMY_PERMISSIONS],
  },
  "token-noperm": {
    userId: "user-noperm",
    clubId: CLUB,
    permissions: [],
  },
  "token-otherclub": {
    userId: "user-otherclub",
    clubId: OTHER_CLUB,
    permissions: [...ACADEMY_PERMISSIONS],
  },
  "token-guardian": {
    userId: "user-guardian",
    clubId: CLUB,
    guardianId: IDS.guardianId,
    playerIds: [IDS.playerId],
    permissions: [],
  },
};

// ------------------------------------------------------------------
// Provider configuration (demo implementations)
// ------------------------------------------------------------------
const auditRecords: AuditRecord[] = [];

configureAuthentication({
  async verify(token) {
    const principal = TOKENS[token];
    return principal ? { ...principal } : null;
  },
});

configureAuthorization((principal, permission) =>
  (principal.permissions ?? []).includes(permission),
);

configureClubAccess((principal, clubId) =>
  principal.clubId === clubId ||
  (principal.clubIds ?? []).includes(clubId) ||
  (principal.permissions ?? []).includes("academy.all-clubs"),
);

configurePlayerAccess((principal, playerId) => {
  if (principal.guardianId) {
    return (principal.playerIds ?? []).includes(playerId);
  }
  return KNOWN_PLAYER_IDS.has(playerId);
});

configureGuardianAccess((principal, context) => {
  if (principal.guardianId) {
    return (
      principal.guardianId === context.guardianId ||
      (principal.playerIds ?? []).length > 0
    );
  }
  return (principal.permissions ?? []).some((p) =>
    [
      "academy.guardians.read",
      "academy.guardians.manage",
      "academy.players.read",
    ].includes(p),
  );
});

configureConsentService(async () => true);

configureAuditWriter(async (record) => {
  auditRecords.push(record);
});

// ------------------------------------------------------------------
// Demo database: in-memory SqlClient seeded with the fixtures the
// implemented players/guardians/consents services read and write.
// Routes whose controllers are still `pending` never touch it.
// ------------------------------------------------------------------
const demoDb = new FakeSqlClient();

const iso = "2026-01-01T00:00:00Z";
demoDb.seed("academy_players", [
  {
    id: IDS.playerId,
    club_id: CLUB,
    first_name: "Demo",
    last_name: "Player",
    date_of_birth: "2012-05-14",
    gender: "male",
    status: "active",
    joined_at: iso,
    created_at: iso,
    updated_at: iso,
  },
  {
    id: IDS.playerId2,
    club_id: CLUB,
    first_name: "Demo",
    last_name: "Player Two",
    date_of_birth: "2013-01-01",
    gender: "female",
    status: "active",
    joined_at: iso,
    created_at: iso,
    updated_at: iso,
  },
]);

demoDb.seed("academy_teams", [
  {
    id: IDS.teamId,
    club_id: CLUB,
    name: "U12 Lions",
    age_group: "U12",
    category: "academy",
    season: "2026/27",
    status: "active",
    created_at: iso,
    updated_at: iso,
  },
]);

demoDb.seed("team_players", [
  {
    id: "tp-demo-1",
    club_id: CLUB,
    team_id: IDS.teamId,
    player_id: IDS.playerId,
    jersey_number: 10,
    role: "player",
    joined_at: iso,
    left_at: null,
    created_at: iso,
    updated_at: iso,
  },
]);

demoDb.seed("guardians", [
  {
    id: IDS.guardianId,
    club_id: CLUB,
    user_id: null,
    first_name: "Demo",
    last_name: "Guardian",
    email: "guardian@demo.club",
    phone: "+15550000",
    address: null,
    emergency_contact: false,
    created_at: iso,
    updated_at: iso,
  },
]);

demoDb.seed("player_guardians", [
  {
    id: "link-demo-1",
    club_id: CLUB,
    player_id: IDS.playerId,
    guardian_id: IDS.guardianId,
    relationship: "parent",
    is_primary: true,
    can_collect: true,
    can_consent: true,
    active: true,
    contact_permissions: [],
    created_at: iso,
    updated_at: iso,
  },
]);

demoDb.seed("guardian_consents", [
  {
    id: IDS.consentId,
    club_id: CLUB,
    player_id: IDS.playerId,
    guardian_id: IDS.guardianId,
    consent_type: "photography",
    status: "pending",
    granted_at: null,
    expires_at: null,
    withdrawn_at: null,
    purpose: "match day photos",
    version: "1.0",
    valid_until: "2027-01-01",
    metadata: {},
    created_at: iso,
    updated_at: iso,
  },
]);

await closeDatabase();
configureDatabase(async () => demoDb);

// Default in-memory idempotency store is fine for the demo.

// ------------------------------------------------------------------
// App
// ------------------------------------------------------------------
const app = express();
app.use(express.json());

// Demo stand-in for a multer-style multipart parser: populates
// req.file based on the x-demo-upload header so validateUpload
// can be exercised without a real multipart dependency.
app.use((req, _res, next) => {
  const mode = req.headers["x-demo-upload"];
  if (mode === "pdf") {
    (req as express.Request & { file?: unknown }).file = {
      fieldname: "file",
      originalname: "demo.pdf",
      mimetype: "application/pdf",
      size: 128,
      buffer: Buffer.from("%PDF-1.4 demo bytes"),
    };
  } else if (mode === "bad-magic") {
    (req as express.Request & { file?: unknown }).file = {
      fieldname: "file",
      originalname: "fake.png",
      mimetype: "image/png",
      size: 64,
      buffer: Buffer.from("this is not a png"),
    };
  } else if (mode === "exe") {
    (req as express.Request & { file?: unknown }).file = {
      fieldname: "file",
      originalname: "evil.exe",
      mimetype: "application/x-msdownload",
      size: 64,
      buffer: Buffer.from("MZ demo"),
    };
  }
  next();
});

app.use(BASE_PATH, academyRouter);

const server = app.listen(0, "127.0.0.1");
await new Promise<void>((resolve) =>
  server.once("listening", resolve),
);
const address = server.address();
if (!address || typeof address === "string") {
  throw new Error("failed to bind demo server");
}
const BASE = `http://127.0.0.1:${address.port}${BASE_PATH}`;

// ------------------------------------------------------------------
// Request helper + assertions
// ------------------------------------------------------------------
interface RouteCase {
  method: string;
  path: string;
  body?: unknown;
  query?: Record<string, string>;
  headers?: Record<string, string>;
  token?: string | null;
  expect?: number;
  note?: string;
}

let passed = 0;
let failed = 0;
const failures: string[] = [];

async function call(
  method: string,
  path: string,
  opts: {
    body?: unknown;
    query?: Record<string, string>;
    headers?: Record<string, string>;
    token?: string | null;
  } = {},
): Promise<{ status: number; body: unknown }> {
  const url = new URL(`${BASE}${path}`);
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    url.searchParams.set(k, v);
  }
  const headers: Record<string, string> = {
    ...(opts.headers ?? {}),
  };
  if (opts.token !== null) {
    headers.authorization = `Bearer ${opts.token ?? "token-admin"}`;
  }
  let payload: string | undefined;
  if (opts.body !== undefined) {
    headers["content-type"] = "application/json";
    payload = JSON.stringify(opts.body);
  }
  const res = await fetch(url, {
    method,
    headers,
    body: payload,
  });
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status, body };
}

async function check(c: RouteCase): Promise<void> {
  const { status, body } = await call(c.method, c.path, {
    body: c.body,
    query: c.query,
    headers: c.headers,
    token: c.token,
  });
  const expected = c.expect ?? 501;
  const label = `${c.method} ${c.path}${c.note ? ` (${c.note})` : ""}`;
  if (status === expected) {
    passed++;
  } else {
    failed++;
    failures.push(
      `${label}: expected ${expected}, got ${status} :: ${JSON.stringify(body)}`,
    );
  }
}

const ADMIN = undefined; // default token-admin
const P = IDS.playerId;
const G = IDS.guardianId;
const T = IDS.teamId;
const C = IDS.coachId;
const S = IDS.sessionId;
const PL = IDS.planId;
const GL = IDS.goalId;
const A = IDS.assessmentId;
const TM = IDS.templateId;
const TR = IDS.trialId;
const R = IDS.registrationId;
const AG = IDS.agreementId;
const PA = IDS.pathwayId;
const ST = IDS.stageId;
const TS = IDS.transitionId;
const CA = IDS.caseId;
const D = IDS.documentId;
const E = IDS.eventId;
const PT = IDS.participantId;
const CO = IDS.consentId;
const AT = IDS.attendanceId;
const Q = IDS.qualificationId;

const PLAYER_BODY = {
  firstName: "Demo",
  lastName: "Player",
  dateOfBirth: "2012-05-14",
  gender: "male",
  status: "active",
  teamId: T,
};
const TEAM_BODY = {
  name: "U12 Lions",
  ageGroup: "U12",
  season: "2026/27",
  category: "academy",
};
const COACH_BODY = {
  firstName: "Demo",
  lastName: "Coach",
  role: "head_coach",
  email: "coach@demo.club",
  phone: "+15550001",
};
const EVENT_BODY = {
  title: "Demo Event",
  type: "match",
  startsAt: "2026-12-20T10:00:00Z",
  location: "Demo Ground",
};
const AGREEMENT_BODY = {
  playerId: P,
  type: "player_contract",
  title: "Demo Academy Agreement",
  terms: "demo terms",
  startDate: "2026-01-01",
  endDate: "2027-06-30",
};
const isoNow = "2026-12-09T10:00:00Z";

const routes: RouteCase[] = [
  // ---------------- players (implemented) ----------------
  { method: "GET", path: "/players", expect: 200 },
  { method: "POST", path: "/players", body: PLAYER_BODY, expect: 201 },
  { method: "GET", path: `/players/${P}`, expect: 200 },
  { method: "PATCH", path: `/players/${P}`, body: { firstName: "Demo", lastName: "Updated" }, expect: 200 },
  { method: "PATCH", path: `/players/${P}/status`, body: { status: "inactive", reason: "demo" }, expect: 200 },
  { method: "GET", path: `/players/${P}/teams`, expect: 200 },
  { method: "GET", path: `/players/${P}/history`, expect: 200 },
  { method: "GET", path: `/players/${P}/development`, expect: 200 },

  // ---------------- guardian-consents (implemented) ----------------
  // Runs before the guardians unlink below so the seeded
  // player_guardians link is still active for consent rules.
  { method: "POST", path: "/guardian-consents", body: { playerId: P, guardianId: G, consentType: "photography", purpose: "match day photos", version: "1.0", validUntil: "2027-01-01" }, expect: 201 },
  { method: "GET", path: `/guardian-consents/players/${P}`, expect: 200 },
  { method: "GET", path: "/guardian-consents/check", query: { consentType: "photography", purpose: "match day photos" }, expect: 200 },
  { method: "GET", path: `/guardian-consents/${CO}`, expect: 200 },
  { method: "PATCH", path: `/guardian-consents/${CO}`, body: { purpose: "updated purpose" }, expect: 200 },
  { method: "POST", path: `/guardian-consents/${CO}/approve`, body: { decision: "granted" }, expect: 200 },
  { method: "POST", path: `/guardian-consents/${CO}/withdraw`, body: { decision: "withdrawn" }, expect: 200 },
  { method: "GET", path: `/guardian-consents/${CO}/history`, expect: 200 },

  // ---------------- guardians (implemented) ----------------
  { method: "GET", path: "/guardians", expect: 200 },
  { method: "POST", path: "/guardians", body: { firstName: "Demo", lastName: "Guardian Two", email: "guardian2@demo.club", phone: "+15551234" }, expect: 201 },
  { method: "GET", path: `/guardians/${G}`, expect: 200 },
  { method: "PATCH", path: `/guardians/${G}`, body: { phone: "+15559999" }, expect: 200 },
  { method: "POST", path: `/guardians/${G}/players`, body: { playerId: P, relationship: "parent", contactPermissions: ["email"] }, expect: 201 },
  { method: "GET", path: `/guardians/${G}/players`, expect: 200 },
  { method: "PATCH", path: `/guardians/${G}/contact-preferences`, body: { contactPermissions: ["email", "sms"] }, expect: 200 },
  // Unlink runs last: it deactivates the seeded relationship.
  { method: "DELETE", path: `/guardians/${G}/players/${P}`, expect: 200 },

  // ---------------- teams ----------------
  { method: "GET", path: "/teams" },
  { method: "POST", path: "/teams", body: TEAM_BODY },
  { method: "GET", path: `/teams/${T}` },
  { method: "PATCH", path: `/teams/${T}`, body: { name: "U12 Lions FC" } },
  { method: "POST", path: `/teams/${T}/players`, body: { playerId: P, squadCategory: "academy" } },
  { method: "DELETE", path: `/teams/${T}/players/${P}` },
  { method: "POST", path: `/teams/${T}/coaches`, body: { coachId: C, role: "assistant" } },
  { method: "DELETE", path: `/teams/${T}/coaches/${C}` },
  { method: "GET", path: `/teams/${T}/roster` },
  { method: "GET", path: `/teams/${T}/history` },

  // ---------------- coaches ----------------
  { method: "GET", path: "/coaches" },
  { method: "POST", path: "/coaches", body: COACH_BODY },
  { method: "GET", path: `/coaches/${C}` },
  { method: "PATCH", path: `/coaches/${C}`, body: { role: "assistant_coach" } },
  { method: "GET", path: `/coaches/${C}/teams` },
  { method: "POST", path: `/coaches/${C}/qualifications`, body: { qualificationType: "FA Level 2", reference: "FA-123", issuedAt: "2024-01-01", expiresAt: "2027-01-01" } },
  { method: "PATCH", path: `/coaches/${C}/qualifications/${Q}`, body: { verified: true, verifiedAt: "2026-01-01" } },

  // ---------------- training-sessions ----------------
  { method: "GET", path: "/training-sessions" },
  { method: "POST", path: "/training-sessions", body: { teamId: T, title: "Demo Session", scheduledAt: isoNow, endsAt: "2026-12-09T11:30:00Z", location: "Pitch 1", focus: "ball mastery", coachIds: [C], playerIds: [P] } },
  { method: "GET", path: `/training-sessions/${S}` },
  { method: "PATCH", path: `/training-sessions/${S}`, body: { location: "Pitch 2" } },
  { method: "POST", path: `/training-sessions/${S}/cancel`, body: { reason: "demo" } },
  { method: "PUT", path: `/training-sessions/${S}/coaches`, body: { coachIds: [C] } },
  { method: "GET", path: `/training-sessions/${S}/participants` },
  { method: "POST", path: `/training-sessions/${S}/complete` },

  // ---------------- attendance ----------------
  { method: "GET", path: "/attendance/report" },
  { method: "GET", path: `/attendance/players/${P}/history` },
  { method: "GET", path: `/attendance/teams/${T}/summary` },
  { method: "GET", path: "/attendance" },
  { method: "POST", path: "/attendance", body: { sessionId: S, records: [{ playerId: P, status: "present" }, { playerId: IDS.playerId2, status: "late", reason: "transport" }] } },
  { method: "PATCH", path: `/attendance/${AT}`, body: { status: "excused", reason: "illness" } },

  // ---------------- development-plans ----------------
  { method: "GET", path: "/development-plans" },
  { method: "POST", path: "/development-plans", body: { playerId: P, title: "Season Development Plan", periodStart: "2026-08-01", periodEnd: "2027-06-30" } },
  { method: "GET", path: `/development-plans/${PL}` },
  { method: "PATCH", path: `/development-plans/${PL}`, body: { title: "Updated Plan" } },
  { method: "POST", path: `/development-plans/${PL}/goals`, body: { title: "Improve weak foot", description: "demo", targetDate: "2027-03-01", metric: "pass accuracy" } },
  { method: "PATCH", path: `/development-plans/${PL}/goals/${GL}`, body: { title: "Improve weak foot v2" } },
  { method: "POST", path: `/development-plans/${PL}/goals/${GL}/complete`, body: { outcome: "met" } },
  { method: "POST", path: `/development-plans/${PL}/reviews`, body: { scheduledAt: isoNow, notes: "demo review" } },
  { method: "POST", path: `/development-plans/${PL}/feedback`, body: { note: "Great progress this month", rating: 5 } },
  { method: "GET", path: `/development-plans/${PL}/history` },

  // ---------------- assessments ----------------
  { method: "GET", path: "/assessments/compare" },
  { method: "GET", path: "/assessments/templates" },
  { method: "POST", path: "/assessments/templates", body: { name: "Technical Template", category: "technical", fields: [{ key: "pace", label: "Pace", type: "scale" }] } },
  { method: "GET", path: `/assessments/players/${P}/history` },
  { method: "POST", path: `/assessments/players/${P}/technical`, body: { scores: { pace: 4, technique: 3 }, observations: "demo", assessedAt: "2026-12-01" } },
  { method: "GET", path: "/assessments" },
  { method: "POST", path: "/assessments", body: { playerId: P, category: "tactical", type: "scheduled", scores: { vision: 4 }, observations: "demo" } },
  { method: "GET", path: `/assessments/${A}` },
  { method: "PATCH", path: `/assessments/${A}`, body: { observations: "updated" } },

  // ---------------- trials ----------------
  { method: "POST", path: "/trials/applications", body: { firstName: "Trial", lastName: "Candidate", dateOfBirth: "2013-02-02", guardianName: "Parent Name", guardianEmail: "parent@demo.club", guardianPhone: "+15557777" }, token: null, note: "public" },
  { method: "GET", path: "/trials" },
  { method: "GET", path: `/trials/${TR}` },
  { method: "POST", path: `/trials/${TR}/schedule`, body: { scheduledAt: isoNow, location: "Trial Pitch", evaluatorIds: [C] } },
  { method: "POST", path: `/trials/${TR}/feedback/scout`, body: { scores: { technique: 4 }, notes: "scout notes", source: "scout" } },
  { method: "POST", path: `/trials/${TR}/feedback/coach`, body: { scores: { athleticism: 5 }, notes: "coach notes", source: "coach" } },
  { method: "POST", path: `/trials/${TR}/decision`, body: { decision: "approved", notes: "demo" } },
  { method: "POST", path: `/trials/${TR}/approve` },
  { method: "POST", path: `/trials/${TR}/reject`, body: { notes: "demo" } },
  { method: "POST", path: `/trials/${TR}/convert` },

  // ---------------- registrations ----------------
  { method: "GET", path: "/registrations/eligibility", query: { competitionId: "comp-001", asOf: "2026-12-09" } },
  { method: "GET", path: "/registrations" },
  { method: "POST", path: "/registrations", body: { playerId: P, competitionId: "comp-001", season: "2026/27" } },
  { method: "GET", path: `/registrations/${R}` },
  { method: "PATCH", path: `/registrations/${R}`, body: { season: "2027/28" } },
  { method: "POST", path: `/registrations/${R}/submit` },
  { method: "POST", path: `/registrations/${R}/approve` },
  { method: "POST", path: `/registrations/${R}/reject`, body: { reason: "incomplete docs" } },
  { method: "POST", path: `/registrations/${R}/renew` },
  { method: "GET", path: `/registrations/${R}/expiry` },
  { method: "POST", path: `/registrations/${R}/reconcile` },

  // ---------------- contracts ----------------
  { method: "GET", path: "/contracts" },
  { method: "POST", path: "/contracts", body: AGREEMENT_BODY },
  { method: "GET", path: `/contracts/${AG}` },
  { method: "PATCH", path: `/contracts/${AG}`, body: { title: "Updated Agreement" } },
  { method: "POST", path: `/contracts/${AG}/submit` },
  { method: "POST", path: `/contracts/${AG}/approve`, body: { decision: "approved", notes: "ok" } },
  { method: "POST", path: `/contracts/${AG}/reject`, body: { decision: "rejected" } },
  { method: "POST", path: `/contracts/${AG}/send-for-signature`, body: { signerName: "Demo Player", signerEmail: "player@demo.club" } },
  { method: "GET", path: `/contracts/${AG}/signature-status` },
  { method: "POST", path: `/contracts/${AG}/renewals` },
  { method: "POST", path: `/contracts/${AG}/terminate`, body: { reason: "demo termination", effectiveDate: "2026-12-31" } },

  // ---------------- pathways ----------------
  { method: "GET", path: `/pathways/players/${P}/progression` },
  { method: "GET", path: `/pathways/players/${P}/transitions` },
  { method: "POST", path: "/pathways/transitions", body: { playerId: P, toStageId: ST, notes: "ready for next stage" } },
  { method: "POST", path: `/pathways/transitions/${TS}/approve`, body: { decision: "approved" } },
  { method: "POST", path: `/pathways/transitions/${TS}/reject`, body: { decision: "rejected", notes: "not yet" } },
  { method: "GET", path: "/pathways" },
  { method: "POST", path: "/pathways", body: { name: "Academy Pathway", description: "U9 to U18" } },
  { method: "GET", path: `/pathways/${PA}` },
  { method: "PATCH", path: `/pathways/${PA}`, body: { name: "Academy Pathway v2" } },
  { method: "POST", path: `/pathways/${PA}/stages`, body: { name: "Foundation", order: 1, minAge: 9, criteria: "demo" } },
  { method: "PATCH", path: `/pathways/${PA}/stages/${ST}`, body: { order: 2 } },

  // ---------------- safeguarding ----------------
  { method: "GET", path: "/safeguarding/cases" },
  { method: "POST", path: "/safeguarding/reports", body: { category: "welfare_concern", description: "demo report", immediateRisk: false, subjectPlayerId: P } },
  { method: "GET", path: `/safeguarding/cases/${CA}` },
  { method: "POST", path: `/safeguarding/cases/${CA}/assign`, body: { officerId: "officer-001" } },
  { method: "PATCH", path: `/safeguarding/cases/${CA}`, body: { status: "under_investigation", notes: "demo" } },
  { method: "POST", path: `/safeguarding/cases/${CA}/actions`, body: { action: "contacted guardian", notes: "demo" } },
  { method: "POST", path: `/safeguarding/cases/${CA}/reviews`, body: { outcome: "no further action", notes: "demo" } },
  { method: "GET", path: `/safeguarding/cases/${CA}/audit` },

  // ---------------- documents ----------------
  { method: "POST", path: "/documents/upload", headers: { "x-demo-upload": "pdf" } },
  { method: "GET", path: `/documents/players/${P}` },
  { method: "GET", path: "/documents" },
  { method: "POST", path: "/documents", body: { playerId: P, documentType: "medical", title: "Medical Form", expiryDate: "2027-06-30", classification: "confidential" } },
  { method: "GET", path: `/documents/${D}` },
  { method: "POST", path: `/documents/${D}/download-url` },
  { method: "PUT", path: `/documents/${D}`, headers: { "x-demo-upload": "pdf" } },
  { method: "POST", path: `/documents/${D}/verify`, body: { decision: "verified", notes: "ok" } },
  { method: "POST", path: `/documents/${D}/reject`, body: { decision: "rejected" } },
  { method: "PATCH", path: `/documents/${D}/expiry`, body: { expiryDate: "2028-01-01" } },
  { method: "GET", path: `/documents/${D}/verification-history` },

  // ---------------- events ----------------
  { method: "GET", path: "/events/camps" },
  { method: "POST", path: "/events/camps", body: { ...EVENT_BODY, type: "camp", title: "Winter Camp" } },
  { method: "GET", path: "/events/tournaments" },
  { method: "POST", path: "/events/tournaments", body: { ...EVENT_BODY, type: "tournament", title: "Regional Cup" } },
  { method: "GET", path: "/events/parent-meetings" },
  { method: "POST", path: "/events/parent-meetings", body: { ...EVENT_BODY, type: "parent_meeting", title: "Parent Meeting" } },
  { method: "GET", path: "/events/development-events" },
  { method: "POST", path: "/events/development-events", body: { ...EVENT_BODY, type: "development", title: "Skills Day" } },
  { method: "GET", path: "/events" },
  { method: "POST", path: "/events", body: EVENT_BODY },
  { method: "GET", path: `/events/${E}` },
  { method: "PATCH", path: `/events/${E}`, body: { location: "New Ground" } },
  { method: "POST", path: `/events/${E}/cancel`, body: { reason: "weather" } },
  { method: "POST", path: `/events/${E}/participants`, body: { playerId: P, name: "Demo Player" } },
  { method: "DELETE", path: `/events/${E}/participants/${PT}` },

  // ---------------- reports ----------------
  { method: "GET", path: "/reports/overview" },
  { method: "GET", path: "/reports/players" },
  { method: "GET", path: "/reports/teams" },
  { method: "GET", path: "/reports/attendance" },
  { method: "GET", path: "/reports/development" },
  { method: "GET", path: "/reports/assessments" },
  { method: "GET", path: "/reports/trials" },
  { method: "GET", path: "/reports/registrations" },
  { method: "GET", path: "/reports/coaches" },
  { method: "GET", path: "/reports/progression" },
];

console.log(`Route sweep: ${routes.length} routes\n`);
for (const r of routes) {
  await check(r);
}

// ------------------------------------------------------------------
// Middleware negative / behaviour tests
// ------------------------------------------------------------------
console.log("\nMiddleware tests:\n");

// authenticate: missing header -> 401
await check({ method: "GET", path: "/players", token: null, expect: 401, note: "no auth header" });
// authenticate: malformed scheme -> 401
{
  const res = await fetch(`${BASE}/players`, {
    headers: { authorization: "Basic abc" },
  });
  const ok = res.status === 401;
  ok ? passed++ : (failed++, failures.push(`malformed auth scheme: got ${res.status}`));
}
// authenticate: unknown token -> 401
await check({ method: "GET", path: "/players", token: "token-bogus", expect: 401, note: "bad token" });
// authorize: authenticated but zero permissions -> 403
await check({ method: "GET", path: "/players", token: "token-noperm", expect: 403, note: "no permissions" });
// requireClubContext: valid token+perms but wrong club -> 403
// (explicit clubId target so it cannot fall back to own club)
await check({ method: "GET", path: "/players", token: "token-otherclub", query: { clubId: CLUB }, expect: 403, note: "wrong club" });
// validateBody: invalid create player -> 400
await check({ method: "POST", path: "/players", body: { firstName: "" }, expect: 400, note: "invalid body" });
// validateParams: missing required query on eligibility -> 400
await check({ method: "GET", path: "/registrations/eligibility", expect: 400, note: "missing competitionId" });
// requirePlayerAccess: staff token, unknown player -> 403 (fail closed)
await check({ method: "GET", path: `/players/${IDS.unknownPlayerId}`, expect: 403, note: "player access denied" });
// guardian principal with no staff permissions -> 403 on staff route
await check({ method: "GET", path: "/players", token: "token-guardian", expect: 403, note: "guardian on staff route" });
// guardian-consents check without required query -> 400
await check({ method: "GET", path: "/guardian-consents/check", expect: 400, note: "missing consent query" });
// notFound: unmatched module path -> 404
await check({ method: "GET", path: "/no-such-route", expect: 404, note: "not found" });

// validateUpload: no file -> 400, disallowed mime -> 415, magic mismatch -> 415, valid -> 501
await check({ method: "POST", path: "/documents/upload", headers: { "x-demo-upload": "none" }, expect: 400, note: "upload: no file" });
await check({ method: "POST", path: "/documents/upload", headers: { "x-demo-upload": "exe" }, expect: 415, note: "upload: bad mime" });
await check({ method: "POST", path: "/documents/upload", headers: { "x-demo-upload": "bad-magic" }, expect: 415, note: "upload: magic bytes" });
await check({ method: "POST", path: "/documents/upload", headers: { "x-demo-upload": "pdf" }, expect: 501, note: "upload: valid file" });

// public trial application: no token needed, valid -> 501, invalid -> 400
await check({
  method: "POST",
  path: "/trials/applications",
  token: null,
  body: { firstName: "Pub", lastName: "Applicant", dateOfBirth: "2013-01-01", guardianName: "G", guardianEmail: "g@demo.club" },
  expect: 501,
  note: "public application",
});
await check({
  method: "POST",
  path: "/trials/applications",
  token: null,
  body: { firstName: "Pub" },
  expect: 400,
  note: "public application invalid",
});

// idempotency: same key replays stored response, handler runs once
{
  const key = "idem-demo-1";
  const before = auditRecords.filter((r) => r.action === "registrations.create").length;
  const r1 = await call("POST", "/registrations", {
    body: { playerId: P, competitionId: "comp-001" },
    headers: { "idempotency-key": key },
  });
  const r2 = await call("POST", "/registrations", {
    body: { playerId: P, competitionId: "comp-001" },
    headers: { "idempotency-key": key },
  });
  const after = auditRecords.filter((r) => r.action === "registrations.create").length;
  const ok =
    r1.status === 501 &&
    r2.status === 501 &&
    JSON.stringify(r1.body) === JSON.stringify(r2.body) &&
    after - before === 1;
  ok ? passed++ : (failed++, failures.push(`idempotency replay failed: ${r1.status}/${r2.status}, audits ${before}->${after}`));
  console.log(`  idempotency replay: ${ok ? "PASS" : "FAIL"}`);
}

// rate limit: publicApplicationRateLimit = 5/min (sweep used 1)
{
  const statuses: number[] = [];
  for (let i = 0; i < 6; i++) {
    const res = await call("POST", "/trials/applications", {
      token: null,
      body: { firstName: "Flood", lastName: "Test", dateOfBirth: "2013-01-01", guardianName: "G", guardianEmail: "f@demo.club" },
    });
    statuses.push(res.status);
  }
  const limited = statuses.filter((s) => s === 429).length;
  const ok = limited >= 1 && statuses.every((s) => s === 501 || s === 429);
  ok ? passed++ : (failed++, failures.push(`public rate limit: statuses ${statuses.join(",")}`));
  console.log(`  publicApplicationRateLimit burst: ${statuses.join(",")} -> ${ok ? "PASS" : "FAIL"}`);
}

// strictRateLimit = 10/min keyed by userId (fresh user-admin-2)
{
  const statuses: number[] = [];
  for (let i = 0; i < 12; i++) {
    const res = await call("POST", `/contracts/${AG}/approve`, {
      token: "token-admin-2",
      body: { decision: "approved" },
    });
    statuses.push(res.status);
  }
  const ok = statuses.slice(0, 10).every((s) => s === 501) && statuses.slice(10).every((s) => s === 429);
  ok ? passed++ : (failed++, failures.push(`strictRateLimit burst: ${statuses.join(",")}`));
  console.log(`  strictRateLimit burst: ${statuses.join(",")} -> ${ok ? "PASS" : "FAIL"}`);
}

// audit writer received records
{
  const ok = auditRecords.length > 0;
  ok ? passed++ : (failed++, failures.push("audit writer received no records"));
  console.log(`  audit records captured: ${auditRecords.length} -> ${ok ? "PASS" : "FAIL"}`);
}

// ------------------------------------------------------------------
// Report
// ------------------------------------------------------------------
console.log(`\n========================================`);
console.log(`PASS: ${passed}  FAIL: ${failed}`);
if (failures.length) {
  console.log("\nFailures:");
  for (const f of failures) console.log(`  - ${f}`);
}

server.close();
process.exit(failed > 0 ? 1 : 0);
