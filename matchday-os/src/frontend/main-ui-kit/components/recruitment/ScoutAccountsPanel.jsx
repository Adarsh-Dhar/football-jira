import React, { useMemo, useState } from "react";
import { Box, Button, Inline, SectionMessage, Select, Stack, Text } from "@forge/react";

import { apiRequest } from "../../api";
import { Field, LoadingOrError, Panel, normaliseError, safeText, softPanelStyles, useApiList } from "../shared/ui";

const BASE = "/modules/recruitment-scouting-talent-identification";
const STAFF_PATH = "/modules/staff-management-human-resources/staff";

/**
 * Configuration > Scout accounts (admin only). Links a staff record
 * (hr_staff) to a club member's login so "My assignments" and report
 * ownership resolve server-side. The Atlassian account id on the
 * member row is what the Jira integration (Phase 8) will assign work to.
 */
export default function ScoutAccountsPanel() {
  const accounts = useApiList(`${BASE}/scouts`, { pageSize: 200 });
  const members = useApiList(`${BASE}/scouts/members`, { pageSize: 200 });
  const staff = useApiList(STAFF_PATH, { pageSize: 200 });

  const [staffChoice, setStaffChoice] = useState(null);
  const [memberChoice, setMemberChoice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const linkedStaff = useMemo(
    () => new Set(accounts.items.map((a) => a.staffId)),
    [accounts.items],
  );
  const staffOptions = staff.items
    .filter((s) => !linkedStaff.has(s.id))
    .map((s) => ({ label: safeText(s.fullName || s.id, 80), value: s.id }));
  const memberOptions = members.items
    .filter((m) => !m.linked)
    .map((m) => ({
      label: safeText(
        `${m.accountId || m.userId}${m.roles?.length ? ` (${m.roles.join(", ")})` : ""}`,
        90,
      ),
      value: m.userId,
    }));

  async function link() {
    if (!staffChoice || !memberChoice) {
      setError("Choose both a staff record and a login account.");
      return;
    }
    setSaving(true);
    setError("");
    setDone("");
    try {
      await apiRequest(`${BASE}/scouts/link`, {
        method: "POST",
        body: { staffId: staffChoice.value, userId: memberChoice.value },
      });
      setDone(`Linked ${staffChoice.label}.`);
      setStaffChoice(null);
      setMemberChoice(null);
      accounts.reload();
      members.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setSaving(false);
    }
  }

  const staffName = (id) =>
    accounts.items.find((a) => a.staffId === id)?.staffName || id;

  return (
    <Panel
      title="Scout accounts"
      subtitle="Link each scout's staff record to their club login. Until linked, a scout sees no assignments."
    >
      <Stack space="space.150">
        <LoadingOrError
          loading={accounts.loading || members.loading || staff.loading}
          error={accounts.error || members.error || staff.error}
        />
        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
        {done ? <SectionMessage appearance="success">{done}</SectionMessage> : null}

        <Field label="Staff record">
          <Select
            options={staffOptions}
            value={staffChoice}
            placeholder="Choose a staff member…"
            onChange={setStaffChoice}
          />
        </Field>
        <Field label="Club login">
          <Select
            options={memberOptions}
            value={memberChoice}
            placeholder="Choose a club member…"
            onChange={setMemberChoice}
          />
        </Field>
        <Inline>
          <Button appearance="primary" isDisabled={saving} onClick={() => void link()}>
            {saving ? "Linking…" : "Link scout"}
          </Button>
        </Inline>

        <Stack space="space.100">
          <Text weight="semibold">Linked scouts</Text>
          {accounts.items.length === 0 && !accounts.loading ? (
            <Text size="small" color="color.text.subtle">No scouts linked yet.</Text>
          ) : (
            accounts.items.map((a) => (
              <Box key={a.id} xcss={softPanelStyles}>
                <Text size="small">{safeText(staffName(a.staffId), 80)}</Text>
              </Box>
            ))
          )}
        </Stack>
      </Stack>
    </Panel>
  );
}
