// Receives Jira product events (issue updated / assigned / deleted)
// from the Forge `trigger` module via the Forge Remote endpoint and
// syncs the canonical Jira state onto linked action plans.
//
// Security: the FIT is verified (signature, issuer, audience,
// installation, cloud). The club(s) are resolved ONLY from the
// verified (installation, cloud) pair via platform_forge_user_access -
// never from anything in the request body. Forge events are
// asynchronous, can be delayed and can be redelivered, so the sync is
// idempotent and re-reads canonical Jira data when the payload is thin.
import { Router } from "express";

import { getDatabaseClient } from "../features/academy-youth-development/database/index.ts";
import {
  JiraSyncService,
  jiraStateFromIssue,
  needsCanonicalFetch,
  eventTimeFromPayload,
} from "../features/change-impact-engine/services/index.ts";
import { ScoutingJiraService } from "../features/recruitment-scouting-talent-identification/services/scouting-jira.service.ts";
import type { JiraIssueState } from "../features/change-impact-engine/services/jira-sync.logic.ts";
import { runWithClubContext } from "../shared/database/context.ts";
import {
  InvalidForgeInvocationTokenError,
  verifyForgeSystemInvocation,
} from "./forge-invocation-token.ts";

const router = Router();

const HANDLED = new Set([
  "avi:jira:updated:issue",
  "avi:jira:assigned:issue",
  "avi:jira:deleted:issue",
]);

async function fetchCanonicalState(
  cloudId: string,
  key: string,
  systemToken: string | undefined,
): Promise<JiraIssueState | null> {
  if (!systemToken) return null;
  const res = await fetch(
    `https://api.atlassian.com/ex/jira/${encodeURIComponent(cloudId)}` +
      `/rest/api/3/issue/${encodeURIComponent(key)}?fields=status,assignee,duedate`,
    { headers: { authorization: `Bearer ${systemToken}`, accept: "application/json" } },
  );
  if (res.status === 404) return { key, deleted: true };
  if (!res.ok) throw new Error(`Jira canonical fetch failed (${res.status})`);
  return jiraStateFromIssue(await res.json());
}

router.post("/jira-events", async (req, res) => {
  const bearer = String(req.headers.authorization ?? "");
  const token = bearer.toLowerCase().startsWith("bearer ")
    ? bearer.slice(7).trim()
    : "";

  let identity;
  try {
    identity = await verifyForgeSystemInvocation(token);
  } catch (error) {
    if (error instanceof InvalidForgeInvocationTokenError) {
      res.status(401).json({ error: "Invalid Forge Invocation Token" });
      return;
    }
    throw error;
  }

  const body = (req.body ?? {}) as Record<string, any>;
  const eventType = String(body.eventType ?? "");
  if (!HANDLED.has(eventType)) {
    // Acknowledge unknown events so Forge does not retry them.
    res.status(202).json({ ignored: true });
    return;
  }

  let state: JiraIssueState | null =
    eventType === "avi:jira:deleted:issue"
      ? (() => {
          const s = jiraStateFromIssue(body.issue);
          return s ? { key: s.key, deleted: true } : null;
        })()
      : jiraStateFromIssue(body.issue);
  if (!state) {
    res.status(400).json({ error: "Event has no valid issue key" });
    return;
  }

  // Canonical-first: events can be delayed, duplicated and reordered,
  // so the issue is re-read from Jira whenever a system token is
  // available. The payload is only the fallback (and its own event
  // time is used to drop stale events).
  state = { ...state, eventAt: eventTimeFromPayload(body) };
  if (!state.deleted) {
    const canonical = await fetchCanonicalState(
      identity.cloudId,
      state.key,
      String(req.headers["x-forge-oauth-system"] ?? "") || undefined,
    );
    if (canonical) {
      state = { ...state, ...canonical, eventAt: Date.now() };
    } else if (needsCanonicalFetch(state)) {
      res.status(503).json({ error: "Canonical Jira state unavailable; retry" });
      return;
    }
  }

  const db = await getDatabaseClient();
  // Clubs linked to THIS verified installation + cloud only.
  const clubs = await db.query<{ club_ref: string }>(
    `SELECT DISTINCT club_ref FROM platform_forge_user_access
      WHERE installation_id = $1 AND cloud_id = $2 AND revoked_at IS NULL`,
    [identity.installationId, identity.cloudId],
  );

  const final = state;
  let matched = 0;
  for (const { club_ref } of clubs.rows) {
    const hit = await runWithClubContext(club_ref, async () => {
      // SCOUT DESK: Jira tasks linked to scouting assignments are
      // the active product's sync target. The legacy action-plan
      // sync stays as a fallback so issues linked before the
      // conversion keep working.
      const scouting = await new ScoutingJiraService(db).applyIssueState(
        club_ref,
        final,
      );
      if (scouting) return true;
      return new JiraSyncService(db).applyIssueState(club_ref, final);
    });
    if (hit) matched += 1;
  }
  res.status(200).json({ matched });
});

export default router;
