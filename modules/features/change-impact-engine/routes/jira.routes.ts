import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, requireClubContext,
  requirePermission, validateBody, validateParams,
} from "../middleware/index.ts";
import { HttpError } from "../errors/app-error.ts";
import { getJiraSyncService } from "../services/jira-sync.service.ts";

const KEY = /^[A-Z][A-Z0-9]+-\d+$/;
const router = Router();
router.use(authenticate(), requireClubContext());

const clubOf = (req: { clubId?: string }) => {
  if (!req.clubId) throw new HttpError(500, "Club context missing");
  return req.clubId;
};

// Issue panel: fixture context for ONE Jira issue key.
router.get(
  "/issues/:issueKey",
  requirePermission(Permission.ActionPlansRead),
  validateParams(z.object({ issueKey: z.string().regex(KEY) })),
  auditAccess({ action: "jira.issue-context", resourceType: "action-plans" }),
  async (req, res) => {
    const svc = await getJiraSyncService();
    const ctx = await svc.contextForIssue(clubOf(req), req.params.issueKey as string);
    if (!ctx) {
      res.status(404).json({ error: "No MATCHDAY CONTROL record is linked to this issue" });
      return;
    }
    res.json({ data: ctx });
  },
);

router.get(
  "/staff-map",
  requirePermission(Permission.ActionPlansRead),
  async (req, res) => {
    const svc = await getJiraSyncService();
    res.json({ data: await svc.listStaffMap(clubOf(req)) });
  },
);

router.put(
  "/staff-map",
  requirePermission(Permission.ActionPlansManage),
  validateBody(
    z.strictObject({
      entries: z.array(z.strictObject({
        departmentKey: z.string().trim().min(1).max(100),
        // Atlassian account ids, never display names. An empty string
        // clears the mapping for that department.
        atlassianAccountId: z.string().trim().max(128)
          .regex(/^[A-Za-z0-9:_-]*$/),
      })).min(1).max(50),
    }),
  ),
  auditMutation({ action: "jira.staff-map.upsert", resourceType: "jira-staff-map" }),
  async (req, res) => {
    const svc = await getJiraSyncService();
    res.json({ data: await svc.upsertStaffMap(clubOf(req), req.body.entries) });
  },
);

const ACCOUNT_ID = z.string().trim().min(1).max(128).regex(/^[A-Za-z0-9:_-]+$/);
const inviteBody = z.strictObject({
  departmentKey: z.string().trim().min(1).max(100),
  inviteEmail: z.string().trim().email().max(254),
  atlassianAccountId: ACCOUNT_ID,
});
const inviteIdParams = z.object({ id: z.uuid() });

// The invitee's own Atlassian account id, carried on the verified
// principal. Absent for dev-token principals that predate it.
const accountIdOf = (req: { auth?: { atlassianAccountId?: string } }) =>
  req.auth?.atlassianAccountId ?? "";

router.get(
  "/staff-invites",
  requirePermission(Permission.ActionPlansRead),
  async (req, res) => {
    const svc = await getJiraSyncService();
    res.json({ data: await svc.listStaffInvites(clubOf(req)) });
  },
);

router.post(
  "/staff-invites",
  requirePermission(Permission.ActionPlansManage),
  validateBody(inviteBody),
  auditMutation({ action: "jira.staff-invite.create", resourceType: "jira-staff-invites" }),
  async (req, res) => {
    const svc = await getJiraSyncService();
    res.json({
      data: await svc.createStaffInvite(clubOf(req), {
        ...req.body,
        invitedBy: req.auth?.userId,
      }),
    });
  },
);

router.delete(
  "/staff-invites/:id",
  requirePermission(Permission.ActionPlansManage),
  validateParams(inviteIdParams),
  auditMutation({ action: "jira.staff-invite.revoke", resourceType: "jira-staff-invites" }),
  async (req, res) => {
    const svc = await getJiraSyncService();
    res.json({ data: await svc.revokeStaffInvite(clubOf(req), req.params.id as string) });
  },
);

// Invitee inbox: any club member who can read action plans sees
// only the pending invites addressed to their own Atlassian
// account - the service matches on the verified account id.
router.get(
  "/staff-invites/mine",
  requirePermission(Permission.ActionPlansRead),
  async (req, res) => {
    const svc = await getJiraSyncService();
    res.json({ data: await svc.listMyStaffInvites(clubOf(req), accountIdOf(req)) });
  },
);

router.post(
  "/staff-invites/:id/respond",
  requirePermission(Permission.ActionPlansRead),
  validateParams(inviteIdParams),
  validateBody(z.strictObject({ accept: z.boolean() })),
  auditMutation({ action: "jira.staff-invite.respond", resourceType: "jira-staff-invites" }),
  async (req, res) => {
    const svc = await getJiraSyncService();
    res.json({
      data: await svc.respondToStaffInvite(
        clubOf(req),
        req.params.id as string,
        accountIdOf(req),
        req.body.accept,
      ),
    });
  },
);

const eventParams = z.object({ id: z.uuid() });
const COORD_AUDIT = { resourceType: "change-events" } as const;

router.post(
  "/change-events/:id/coordination/begin",
  requirePermission(Permission.ChangeEventsManage),
  validateParams(eventParams),
  validateBody(z.strictObject({ token: z.uuid().optional() }).optional()),
  auditMutation({ action: "jira.coordination.begin", ...COORD_AUDIT }),
  async (req, res) => {
    const svc = await getJiraSyncService();
    res.json({
      data: await svc.beginCoordination(
        clubOf(req), req.params.id as string, randomUUID(), req.body?.token,
      ),
    });
  },
);

router.post(
  "/change-events/:id/coordination",
  requirePermission(Permission.ChangeEventsManage),
  validateParams(eventParams),
  validateBody(z.strictObject({ issueKey: z.string().regex(KEY), token: z.uuid() })),
  auditMutation({ action: "jira.coordination.link", ...COORD_AUDIT }),
  async (req, res) => {
    const svc = await getJiraSyncService();
    const r = await svc.linkCoordinationIssue(
      clubOf(req), req.params.id as string, req.body.issueKey, req.body.token,
    );
    res.json({ data: { jiraCoordinationKey: r.key, duplicateCreated: r.duplicateCreated } });
  },
);

router.post(
  "/change-events/:id/coordination/release",
  requirePermission(Permission.ChangeEventsManage),
  validateParams(eventParams),
  validateBody(z.strictObject({ token: z.uuid() })),
  auditMutation({ action: "jira.coordination.release", ...COORD_AUDIT }),
  async (req, res) => {
    const svc = await getJiraSyncService();
    await svc.releaseCoordination(clubOf(req), req.params.id as string, req.body.token);
    res.json({ data: { released: true } });
  },
);

export default router;
