import React, { useEffect, useState } from "react";
import {
  Button,
  Inline,
  SectionMessage,
  Spinner,
  Stack,
  Text,
} from "@forge/react";

import { apiRequest } from "../../api";
import { departmentLabel } from "../shared/departments";
import { Panel, normaliseError } from "../shared/ui";

const JIRA_API = "/modules/change-impact-engine/jira";

/**
 * JiraStaffInvites is the invitee side of the staff-mapping flow.
 * An admin invites a person by email; the backend resolves them to
 * an Atlassian account and parks the mapping as pending. When that
 * person opens MATCHDAY CONTROL, their pending invitations appear
 * here and Accept activates the department mapping (they become
 * the Jira assignee for that department's action-plan issues).
 * Renders nothing when there is nothing to answer.
 */
export default function JiraStaffInvites() {
  const [invites, setInvites] = useState(null); // null = loading
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let alive = true;
    apiRequest(`${JIRA_API}/staff-invites/mine`)
      .then((res) => {
        if (alive) setInvites(Array.isArray(res?.data) ? res.data : []);
      })
      .catch((err) => {
        if (alive) {
          setError(normaliseError(err));
          setInvites([]);
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  async function respond(invite, accept) {
    setBusyId(invite.id);
    setError("");
    setNotice("");
    try {
      await apiRequest(`${JIRA_API}/staff-invites/${invite.id}/respond`, {
        method: "POST",
        body: { accept },
      });
      setInvites((current) =>
        (current || []).filter((item) => item.id !== invite.id),
      );
      const label = departmentLabel(invite.departmentKey) || invite.departmentKey;
      setNotice(
        accept
          ? `Accepted - you are now the Jira assignee for ${label}.`
          : `Declined the ${label} invitation.`,
      );
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusyId("");
    }
  }

  if (invites === null) {
    return (
      <Panel title="Jira invitations" subtitle="Loading…">
        <Inline alignBlock="center" space="space.100">
          <Spinner size="small" />
        </Inline>
      </Panel>
    );
  }

  if (!invites.length && !error && !notice) {
    return null;
  }

  return (
    <Panel
      title="Jira invitations"
      subtitle="Department assignments other admins have sent you. Accept to become the Jira assignee for that department's action plans."
    >
      <Stack space="space.150">
        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
        {notice ? <SectionMessage appearance="success">{notice}</SectionMessage> : null}
        {invites.map((invite) => (
          <Stack key={invite.id} space="space.100">
            <Text>
              <Text strong>{departmentLabel(invite.departmentKey) || invite.departmentKey}</Text>{" "}
              - invited for {invite.inviteEmail}
            </Text>
            <Inline space="space.100">
              <Button
                appearance="primary"
                isDisabled={busyId === invite.id}
                onClick={() => void respond(invite, true)}
              >
                {busyId === invite.id ? "Working…" : "Accept"}
              </Button>
              <Button
                appearance="subtle"
                isDisabled={busyId === invite.id}
                onClick={() => void respond(invite, false)}
              >
                Decline
              </Button>
            </Inline>
          </Stack>
        ))}
      </Stack>
    </Panel>
  );
}
