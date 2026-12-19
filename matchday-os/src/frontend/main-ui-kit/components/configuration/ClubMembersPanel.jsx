import React, { useCallback, useEffect, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  Icon,
  Inline,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  Textfield,
} from "@forge/react";

import { apiRequest, getActiveAccountId } from "../../api";
import {
  findJiraUserByEmail,
  inviteeKind,
  lookupJiraUserByAccountId,
} from "../navigation/jira-actions";
import { CLUB_ROLES } from "../../workflows/permissions";
import ConfirmActionModal from "../shared/ConfirmActionModal";
import FormRenderer from "../shared/FormRenderer";
import {
  Field,
  LoadingOrError,
  Panel,
  formatDate,
  normaliseError,
  safeText,
  softPanelStyles,
} from "../shared/ui";

// Club membership and invitations live on the Forge identity
// endpoints (club-identity-routes.ts), not under /modules. They are
// administrator-only server-side; this panel is rendered inside the
// admin-only Configuration destination.
const FORGE = "/forge/club";

// Roles an administrator can grant through the invitation/member
// endpoints. The backend re-validates against CLUB_ROLE_NAMES and
// refuses grants broader than the caller's own.
const GRANTABLE_ROLES = [
  CLUB_ROLES.ADMIN,
  CLUB_ROLES.STAFF,
  CLUB_ROLES.HEAD_SCOUT,
  CLUB_ROLES.SCOUT,
  CLUB_ROLES.RECRUITMENT_DIRECTOR,
  CLUB_ROLES.COACH,
  CLUB_ROLES.MEDICAL,
  CLUB_ROLES.FINANCE,
  CLUB_ROLES.MEDIA,
  CLUB_ROLES.VIEWER,
];

const ROLE_LABELS = {
  [CLUB_ROLES.ADMIN]: "Administrator",
  [CLUB_ROLES.STAFF]: "Staff",
  [CLUB_ROLES.COACH]: "Coach",
  [CLUB_ROLES.MEDICAL]: "Medical",
  [CLUB_ROLES.FINANCE]: "Finance",
  [CLUB_ROLES.MEDIA]: "Media",
  [CLUB_ROLES.VIEWER]: "Viewer",
  [CLUB_ROLES.HEAD_SCOUT]: "Head Scout",
  [CLUB_ROLES.SCOUT]: "Scout",
  [CLUB_ROLES.RECRUITMENT_DIRECTOR]: "Recruitment Director",
};

function roleLabel(role) {
  return ROLE_LABELS[role] || role;
}

/**
 * Configuration > Club members (admin only). Three onboarding jobs
 * the backend already supports but the UI never exposed:
 *   1. invite an Atlassian account and assign its club roles,
 *   2. change roles on an existing membership,
 *   3. create the hr_staff record a scout login is linked to.
 * The scouting-role workflow then continues in Scout accounts:
 * link the staff record to the member's login.
 */
export default function ClubMembersPanel({ onChanged }) {
  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [invitee, setInvitee] = useState("");
  const [inviteeCheck, setInviteeCheck] = useState({ status: "idle", input: "" });
  const [inviteRoles, setInviteRoles] = useState([]);
  const [expiresInDays, setExpiresInDays] = useState("7");
  const [inviting, setInviting] = useState(false);
  const [notice, setNotice] = useState("");

  const [editing, setEditing] = useState(null); // member accountId
  const [editRoles, setEditRoles] = useState([]);
  const [savingRoles, setSavingRoles] = useState(false);
  const [removing, setRemoving] = useState(null); // member accountId
  const [busyId, setBusyId] = useState("");

  const [addingStaff, setAddingStaff] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [memberPayload, invitePayload] = await Promise.all([
        apiRequest(`${FORGE}/members`),
        apiRequest(`${FORGE}/invitations`),
      ]);
      setMembers(memberPayload?.members || []);
      setInvitations(invitePayload?.invitations || []);
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Debounced Jira lookup for the invite field. Email input must resolve
  // to an Atlassian account before it can be invited; account-id input is
  // verified when possible but can still be submitted directly.
  useEffect(() => {
    const value = invitee.trim();
    const kind = inviteeKind(value);
    let cancelled = false;

    if (kind === "empty") {
      setInviteeCheck({ status: "idle", input: value });
      return () => {
        cancelled = true;
      };
    }
    if (kind === "invalid") {
      setInviteeCheck({
        status: "invalid",
        kind,
        input: value,
        message: "Enter a valid email address or Atlassian account ID.",
      });
      return () => {
        cancelled = true;
      };
    }

    setInviteeCheck({ status: "checking", kind, input: value });
    const timer = setTimeout(async () => {
      try {
        if (kind === "email") {
          const user = await findJiraUserByEmail(value);
          if (cancelled) return;
          setInviteeCheck(
            user
              ? {
                  status: "found",
                  kind,
                  input: value,
                  accountId: user.accountId,
                  displayName: user.displayName,
                  email: user.email,
                }
              : {
                  status: "not-found",
                  kind,
                  input: value,
                  message: "No Atlassian account found for this email.",
                },
          );
        } else {
          const user = await lookupJiraUserByAccountId(value);
          if (cancelled) return;
          setInviteeCheck(
            user
              ? {
                  status: "found",
                  kind,
                  input: value,
                  accountId: user.accountId,
                  displayName: user.displayName,
                }
              : {
                  status: "not-found",
                  kind,
                  input: value,
                  accountId: value,
                  message:
                    "No Atlassian user found for this account ID; you can still send the invitation.",
                },
          );
        }
      } catch {
        if (cancelled) return;
        setInviteeCheck({
          status: "error",
          kind,
          input: value,
          accountId: kind === "accountId" ? value : "",
          message:
            kind === "accountId"
              ? "Could not check Atlassian right now; you can still send the invitation."
              : "Could not check Atlassian right now.",
        });
      }
    }, 450);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [invitee]);

  function toggleRole(list, setList, role) {
    setList((current) =>
      current.includes(role)
        ? current.filter((r) => r !== role)
        : [...current, role],
    );
  }

  function inviteTargetAccountId() {
    const input = invitee.trim();
    const kind = inviteeKind(input);
    if (
      inviteeCheck.status === "found" &&
      inviteeCheck.accountId &&
      inviteeCheck.input === input
    ) {
      return inviteeCheck.accountId;
    }
    // Account IDs remain submittable without a successful Jira lookup so
    // the original workflow still works if user search is unavailable.
    return kind === "accountId" ? input : "";
  }

  async function invite() {
    const accountId = inviteTargetAccountId();
    if (!accountId) {
      setError(
        inviteeKind(invitee.trim()) === "email"
          ? "Enter an email address that exists in Atlassian."
          : "Enter the invitee's email or Atlassian account ID.",
      );
      return;
    }
    if (!inviteRoles.length) {
      setError("Choose at least one role for the invitation.");
      return;
    }
    setInviting(true);
    setError("");
    setNotice("");
    try {
      const days = Number.parseInt(expiresInDays, 10);
      await apiRequest(`${FORGE}/invitations`, {
        method: "POST",
        body: {
          accountId,
          roles: inviteRoles,
          ...(Number.isInteger(days) && days >= 1 && days <= 30
            ? { expiresInDays: days }
            : {}),
        },
      });
      const matchedCheck =
        inviteeCheck.input === invitee.trim() ? inviteeCheck : null;
      const inviteeLabel =
        matchedCheck?.displayName || matchedCheck?.email || accountId;
      setNotice(`Invitation sent to ${inviteeLabel}. It is valid for ${Number.isInteger(days) ? days : 7} days.`);
      setInvitee("");
      setInviteeCheck({ status: "idle", input: "" });
      setInviteRoles([]);
      await load();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setInviting(false);
    }
  }

  async function revokeInvitation(invitationId) {
    setBusyId(`invite-${invitationId}`);
    setError("");
    try {
      await apiRequest(`${FORGE}/invitations/${encodeURIComponent(invitationId)}`, {
        method: "DELETE",
      });
      await load();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusyId("");
    }
  }

  function startEdit(member) {
    setEditing(member.accountId);
    setEditRoles(member.roles || []);
  }

  async function saveRoles(member) {
    if (!editRoles.length) {
      setError("A member must keep at least one role.");
      return;
    }
    setSavingRoles(true);
    setError("");
    setNotice("");
    try {
      // permissions are passed through unchanged so explicit grants
      // are never wiped by a role edit.
      await apiRequest(
        `${FORGE}/members/${encodeURIComponent(member.accountId)}`,
        {
          method: "PATCH",
          body: { roles: editRoles, permissions: member.permissions || [] },
        },
      );
      setNotice(`Roles updated for ${member.accountId}.`);
      setEditing(null);
      await load();
      onChanged?.();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setSavingRoles(false);
    }
  }

  async function removeMember(member) {
    setBusyId(`member-${member.accountId}`);
    setError("");
    try {
      await apiRequest(
        `${FORGE}/members/${encodeURIComponent(member.accountId)}`,
        { method: "DELETE" },
      );
      setRemoving(null);
      setNotice(`Removed ${member.accountId} from the club.`);
      await load();
      onChanged?.();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusyId("");
    }
  }

  const selfAccountId = getActiveAccountId();
  const inviteInput = invitee.trim();
  const inviteAccountId = inviteTargetAccountId();
  const inviteeStatus =
    inviteeCheck.input === inviteInput
      ? inviteeCheck
      : { status: inviteInput ? "checking" : "idle", input: inviteInput };

  return (
    <Stack space="space.250">
      <Panel
        title="Club members"
        subtitle="Invite Atlassian accounts, assign club roles and manage memberships. Scouts then link their staff record under Scout accounts."
      >
        <Stack space="space.200">
          <LoadingOrError loading={loading} error={error} />
          {notice ? <SectionMessage appearance="success">{notice}</SectionMessage> : null}

          <Box xcss={softPanelStyles}>
            <Stack space="space.150">
              <Text weight="semibold">Invite a member</Text>
              <Text size="small" color="color.text.subtle">
                Enter the person's email address or Atlassian account ID and the roles they should hold. Email addresses are checked against Jira and matched to the correct account automatically. They accept the invitation from the club invitations picker after signing in.
              </Text>
              <Field label="Email or Atlassian account ID">
                <Textfield
                  value={invitee}
                  onChange={(event) => setInvitee(event.target.value)}
                  placeholder="name@club.com or 712020:abc123-def456"
                />
              </Field>
              {inviteeStatus.status === "checking" ? (
                <Inline alignBlock="center" space="space.100">
                  <Spinner size="small" />
                  <Text size="small" color="color.text.subtle">Checking Atlassian…</Text>
                </Inline>
              ) : null}
              {inviteeStatus.status === "found" ? (
                <Inline alignBlock="center" space="space.100" shouldWrap>
                  <Icon glyph="check-mark" color="color.icon.success" label="" size="small" />
                  <Text size="small" color="color.text.success">
                    Found in Atlassian{inviteeStatus.displayName ? `: ${inviteeStatus.displayName}` : ""}
                    {inviteeStatus.email ? ` (${inviteeStatus.email})` : ""}
                  </Text>
                  <Text size="small" color="color.text.subtle">
                    Account ID: {safeText(inviteeStatus.accountId, 60)}
                  </Text>
                </Inline>
              ) : null}
              {["invalid", "not-found", "error"].includes(inviteeStatus.status) ? (
                <Text size="small" color="color.text.warning">
                  {inviteeStatus.message}
                </Text>
              ) : null}
              <Field label="Roles">
                <Inline shouldWrap space="space.150">
                  {GRANTABLE_ROLES.map((role) => (
                    <Checkbox
                      key={role}
                      label={roleLabel(role)}
                      isChecked={inviteRoles.includes(role)}
                      onChange={() => toggleRole(inviteRoles, setInviteRoles, role)}
                    />
                  ))}
                </Inline>
              </Field>
              <Field label="Invitation expires after (days, 1-30)">
                <Textfield
                  value={expiresInDays}
                  onChange={(event) => setExpiresInDays(event.target.value)}
                />
              </Field>
              <Inline>
                <Button
                  appearance="primary"
                  isDisabled={inviting || !inviteAccountId || !inviteRoles.length}
                  onClick={() => void invite()}
                >
                  {inviting ? "Sending…" : "Send invitation"}
                </Button>
              </Inline>
            </Stack>
          </Box>

          {invitations.length ? (
            <Stack space="space.100">
              <Text weight="semibold">Pending invitations</Text>
              {invitations.map((inv) => (
                <Box key={inv.invitationId} xcss={softPanelStyles}>
                  <Inline spread="space-between" alignBlock="center" shouldWrap>
                    <Stack space="space.025">
                      <Text size="small" weight="semibold">{safeText(inv.accountId, 60)}</Text>
                      <Text size="small" color="color.text.subtle">
                        {(inv.roles || []).map(roleLabel).join(", ")}
                        {inv.expiresAt ? ` · expires ${formatDate(inv.expiresAt)}` : ""}
                      </Text>
                    </Stack>
                    <Button
                      appearance="subtle"
                      isDisabled={busyId === `invite-${inv.invitationId}`}
                      onClick={() => void revokeInvitation(inv.invitationId)}
                    >
                      {busyId === `invite-${inv.invitationId}` ? "Revoking…" : "Revoke"}
                    </Button>
                  </Inline>
                </Box>
              ))}
            </Stack>
          ) : null}

          <Stack space="space.100">
            <Text weight="semibold">Members</Text>
            {members.length === 0 && !loading ? (
              <Text size="small" color="color.text.subtle">No club members yet.</Text>
            ) : (
              members.map((member) => (
                <Box key={member.accountId} xcss={softPanelStyles}>
                  <Stack space="space.100">
                    <Inline spread="space-between" alignBlock="center" shouldWrap>
                      <Stack space="space.025">
                        <Text size="small" weight="semibold">
                          {safeText(member.accountId || member.userId, 60)}
                          {member.accountId === selfAccountId ? " (you)" : ""}
                        </Text>
                        <Text size="small" color="color.text.subtle">
                          {(member.roles || []).map(roleLabel).join(", ") || "No roles"}
                          {member.joinedAt ? ` · joined ${formatDate(member.joinedAt)}` : ""}
                        </Text>
                      </Stack>
                      <Inline space="space.100" alignBlock="center">
                        {member.isActive ? (
                          <Lozenge appearance="success">Active</Lozenge>
                        ) : (
                          <Lozenge appearance="removed">Inactive</Lozenge>
                        )}
                        {editing === member.accountId ? null : (
                          <>
                            <Button appearance="subtle" onClick={() => startEdit(member)}>
                              Edit roles
                            </Button>
                            {member.accountId !== selfAccountId ? (
                              <Button
                                appearance="subtle"
                                isDisabled={busyId === `member-${member.accountId}`}
                                onClick={() => setRemoving(member)}
                              >
                                Remove
                              </Button>
                            ) : null}
                          </>
                        )}
                      </Inline>
                    </Inline>

                    {editing === member.accountId ? (
                      <Stack space="space.100">
                        <Inline shouldWrap space="space.150">
                          {GRANTABLE_ROLES.map((role) => (
                            <Checkbox
                              key={role}
                              label={roleLabel(role)}
                              isChecked={editRoles.includes(role)}
                              onChange={() => toggleRole(editRoles, setEditRoles, role)}
                            />
                          ))}
                        </Inline>
                        <Inline space="space.100">
                          <Button
                            appearance="primary"
                            isDisabled={savingRoles || !editRoles.length}
                            onClick={() => void saveRoles(member)}
                          >
                            {savingRoles ? "Saving…" : "Save roles"}
                          </Button>
                          <Button appearance="subtle" onClick={() => setEditing(null)}>
                            Cancel
                          </Button>
                        </Inline>
                      </Stack>
                    ) : null}
                  </Stack>
                </Box>
              ))
            )}
          </Stack>
        </Stack>
      </Panel>

      <Panel
        title="Staff records"
        subtitle="HR staff records scouts are linked to. Create the record first, then link it to the member's login under Scout accounts."
        action={
          addingStaff ? null : (
            <Button appearance="primary" onClick={() => setAddingStaff(true)}>
              New staff member
            </Button>
          )
        }
      >
        {addingStaff ? (
          <FormRenderer
            formId="staff-create"
            onClose={() => setAddingStaff(false)}
            onCreated={() => {
              setAddingStaff(false);
              setNotice("Staff record created. Link it under Scout accounts below.");
              onChanged?.();
            }}
          />
        ) : (
          <Text size="small" color="color.text.subtle">
            Staff records hold the scout's name and job title; the scout account link connects the record to a club login.
          </Text>
        )}
      </Panel>

      <ConfirmActionModal
        open={Boolean(removing)}
        title="Remove club member"
        description={
          removing
            ? `${removing.accountId} will lose access to this club immediately. Their staff record and scouting history are kept.`
            : ""
        }
        confirmLabel="Remove member"
        danger
        busy={Boolean(removing && busyId === `member-${removing.accountId}`)}
        onConfirm={() => removing && void removeMember(removing)}
        onClose={() => setRemoving(null)}
      />
    </Stack>
  );
}
