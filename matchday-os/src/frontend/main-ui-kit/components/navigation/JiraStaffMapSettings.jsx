import React, { useEffect, useMemo, useRef, useState } from "react";
import { view } from "@forge/bridge";
import {
  Button,
  Inline,
  Label,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  Textfield,
} from "@forge/react";

import { apiRequest } from "../../api";
import { findJiraUserByEmail, lookupJiraUserByAccountId } from "./jira-actions";
import { departmentLabel, IMPACT_DEPARTMENTS } from "../shared/departments";
import { Panel, normaliseError } from "../shared/ui";

const JIRA_API = "/modules/change-impact-engine/jira";

function toDraftMap(entries) {
  const map = {};
  for (const entry of entries || []) {
    map[entry.departmentKey] = entry.atlassianAccountId || "";
  }
  return map;
}

function isEmail(value) {
  return String(value || "").includes("@");
}

/**
 * Validates one field value against Jira: emails go through user
 * search, anything else is treated as an Atlassian account ID.
 * Returns { state, label } for the inline status indicator.
 */
async function checkJiraAccount(value) {
  try {
    if (isEmail(value)) {
      const user = await findJiraUserByEmail(value);
      return user
        ? { state: "found", label: user.displayName }
        : { state: "missing", label: "No Jira user found for this email" };
    }
    const user = await lookupJiraUserByAccountId(value);
    return user
      ? { state: "found", label: user.displayName }
      : { state: "missing", label: "No Jira user has this account ID" };
  } catch {
    return { state: "error", label: "Jira lookup failed - try again" };
  }
}

/**
 * JiraStaffMapSettings is the administrator control for the
 * department -> Atlassian account mapping used when an approved
 * action plan creates its Jira issue.
 *
 * Each field accepts either an Atlassian account ID (mapped
 * immediately) or an email address (resolved to a Jira user and
 * sent as an invitation the person must accept before the mapping
 * activates). Leaving a field empty clears that department's
 * mapping and revokes any pending invitation. The backend
 * enforces impact.action-plans.manage.
 */
export default function JiraStaffMapSettings() {
  // drafts = values currently in the fields; saved = last persisted
  // snapshot used to enable/disable the Save button.
  const [drafts, setDrafts] = useState(null); // null = not loaded
  const [saved, setSaved] = useState({});
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // Per-department Jira existence check: deptKey ->
  // { state: 'checking'|'found'|'missing'|'error', label }.
  const [checks, setChecks] = useState({});
  const validatedRef = useRef({});

  useEffect(() => {
    let alive = true;
    Promise.all([
      apiRequest(`${JIRA_API}/staff-map`),
      apiRequest(`${JIRA_API}/staff-invites`).catch(() => ({ data: [] })),
    ])
      .then(([mapRes, inviteRes]) => {
        if (!alive) return;
        const map = toDraftMap(mapRes?.data);
        setDrafts(map);
        setSaved(map);
        setInvites(Array.isArray(inviteRes?.data) ? inviteRes.data : []);
      })
      .catch((err) => {
        if (alive) setError(normaliseError(err));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  // Debounced Jira existence check for every non-empty field.
  // Each value is looked up once; editing a field re-triggers it.
  useEffect(() => {
    if (!drafts) return undefined;
    const timer = setTimeout(() => {
      for (const dept of IMPACT_DEPARTMENTS) {
        const value = String(drafts[dept.key] || "").trim();
        if (!value) {
          validatedRef.current[dept.key] = "";
          setChecks((current) => ({ ...current, [dept.key]: null }));
          continue;
        }
        if (validatedRef.current[dept.key] === value) continue;
        validatedRef.current[dept.key] = value;
        setChecks((current) => ({
          ...current,
          [dept.key]: { state: "checking", label: "" },
        }));
        checkJiraAccount(value).then((result) => {
          setChecks((current) =>
            current[dept.key]?.state === "checking" &&
            validatedRef.current[dept.key] === value
              ? { ...current, [dept.key]: { ...result, value } }
              : current,
          );
        });
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [drafts]);

  const dirty = useMemo(
    () =>
      Boolean(drafts) &&
      IMPACT_DEPARTMENTS.some(
        (d) => (drafts[d.key] || "") !== (saved[d.key] || ""),
      ),
    [drafts, saved],
  );

  function setAccountId(departmentKey, value) {
    setDrafts((current) =>
      current ? { ...current, [departmentKey]: value } : current,
    );
    setNotice("");
  }

  // Fills every department with the signed-in user's own Atlassian
  // account id (from the Forge view context) so an admin does not
  // have to hunt down account ids manually. Fields stay editable.
  async function useMyAccount() {
    setError("");
    setNotice("");
    try {
      const context = await view.getContext();
      const accountId = String(context?.accountId || "").trim();
      if (!accountId) {
        setError(
          "Your Atlassian account ID is not available in this context. Enter the account IDs manually.",
        );
        return;
      }
      const map = {};
      for (const dept of IMPACT_DEPARTMENTS) {
        map[dept.key] = accountId;
      }
      setDrafts(map);
      setNotice(
        `Filled all departments with your account ID (${accountId}). Review and save the mapping.`,
      );
    } catch {
      setError("Could not read your Atlassian account. Enter the account IDs manually.");
    }
  }

  async function revokeInvite(inviteId) {
    setError("");
    try {
      const res = await apiRequest(`${JIRA_API}/staff-invites/${inviteId}`, {
        method: "DELETE",
      });
      setInvites(Array.isArray(res?.data) ? res.data : []);
      setNotice("Invitation revoked.");
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  async function save() {
    if (!drafts) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const directEntries = [];
      const emailEntries = [];
      const cleared = [];
      for (const dept of IMPACT_DEPARTMENTS) {
        const raw = String(drafts[dept.key] || "").trim();
        if (!raw) {
          cleared.push(dept.key);
          directEntries.push({ departmentKey: dept.key, atlassianAccountId: "" });
        } else if (isEmail(raw)) {
          emailEntries.push({ departmentKey: dept.key, email: raw });
        } else {
          directEntries.push({
            departmentKey: dept.key,
            atlassianAccountId: raw,
          });
        }
      }

      // Empty fields and directly-mapped departments supersede any
      // pending invite for the same department.
      const pendingByDept = new Map(
        (invites || []).map((inv) => [inv.departmentKey, inv.id]),
      );
      const superseded = [
        ...cleared,
        ...directEntries
          .filter((e) => e.atlassianAccountId)
          .map((e) => e.departmentKey),
      ];
      for (const deptKey of superseded) {
        const inviteId = pendingByDept.get(deptKey);
        if (inviteId) {
          await apiRequest(`${JIRA_API}/staff-invites/${inviteId}`, {
            method: "DELETE",
          });
        }
      }

      const mapRes = await apiRequest(`${JIRA_API}/staff-map`, {
        method: "PUT",
        body: { entries: directEntries },
      });
      const map = toDraftMap(mapRes?.data);

      const invited = [];
      for (const entry of emailEntries) {
        const user = await findJiraUserByEmail(entry.email);
        if (!user) {
          throw new Error(
            `No Jira user found for ${entry.email} (${departmentLabel(entry.departmentKey) || entry.departmentKey}). Check the address and try again.`,
          );
        }
        await apiRequest(`${JIRA_API}/staff-invites`, {
          method: "POST",
          body: {
            departmentKey: entry.departmentKey,
            inviteEmail: user.email,
            atlassianAccountId: user.accountId,
          },
        });
        invited.push(
          `${departmentLabel(entry.departmentKey) || entry.departmentKey} → ${user.displayName}`,
        );
      }

      const inviteRes = await apiRequest(`${JIRA_API}/staff-invites`);
      const nextInvites = Array.isArray(inviteRes?.data) ? inviteRes.data : [];
      setInvites(nextInvites);
      setDrafts(map);
      setSaved(map);
      const parts = [];
      if (invited.length) {
        parts.push(`Invitation sent for ${invited.join(", ")}.`);
      }
      parts.push("Jira staff mapping saved.");
      setNotice(parts.join(" "));
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <Panel title="Jira staff mapping" subtitle="Loading…">
        <Inline alignBlock="center" space="space.100">
          <Spinner size="small" />
        </Inline>
      </Panel>
    );
  }

  if (!drafts) {
    return (
      <Panel title="Jira staff mapping">
        <SectionMessage appearance="error">
          <Text>{error || "The staff mapping could not be loaded."}</Text>
        </SectionMessage>
      </Panel>
    );
  }

  return (
    <Panel
      title="Jira staff mapping"
      subtitle="Enter an Atlassian account ID to map a department immediately, or an email address to send an invitation they must accept. Leave empty to create issues unassigned."
    >
      <Stack space="space.150">
        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
        {notice ? <SectionMessage appearance="success">{notice}</SectionMessage> : null}
        {IMPACT_DEPARTMENTS.map((dept) => {
          const pending = invites.find((inv) => inv.departmentKey === dept.key);
          return (
            <Stack key={dept.key} space="space.050">
              <Label labelFor={`staff-map-${dept.key}`}>
                {departmentLabel(dept.key) || dept.label}
              </Label>
              <Textfield
                id={`staff-map-${dept.key}`}
                value={drafts[dept.key] || ""}
                onChange={(event) => setAccountId(dept.key, event.target.value)}
                placeholder="Email or Atlassian account ID"
              />
              {(() => {
                const check = checks[dept.key];
                if (!check) return null;
                if (check.state === "checking") {
                  return (
                    <Text size="small" color="color.text.subtle">
                      Checking Jira…
                    </Text>
                  );
                }
                const ok = check.state === "found";
                const failed = check.state === "error";
                return (
                  <Inline space="space.100" alignBlock="center">
                    <Lozenge appearance={ok ? "success" : failed ? "inprogress" : "removed"}>
                      {ok ? "Found in Jira" : failed ? "Lookup failed" : "Not in Jira"}
                    </Lozenge>
                    <Text size="small" color="color.text.subtle">
                      {check.label}
                    </Text>
                  </Inline>
                );
              })()}
              {pending ? (
                <Inline space="space.100" alignBlock="center">
                  <Lozenge appearance="inprogress">Invite pending</Lozenge>
                  <Text size="small" color="color.text.subtle">
                    {pending.inviteEmail}
                  </Text>
                </Inline>
              ) : null}
            </Stack>
          );
        })}
        {invites.length ? (
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">
              Pending invitations
            </Text>
            {invites.map((inv) => (
              <Inline key={inv.id} space="space.100" alignBlock="center">
                <Text size="small">
                  {departmentLabel(inv.departmentKey) || inv.departmentKey}:{" "}
                  {inv.inviteEmail}
                </Text>
                <Button
                  appearance="subtle"
                  onClick={() => void revokeInvite(inv.id)}
                >
                  Revoke
                </Button>
              </Inline>
            ))}
          </Stack>
        ) : null}
        <Inline space="space.100">
          <Button
            appearance="default"
            isDisabled={saving || !drafts}
            onClick={() => void useMyAccount()}
          >
            Use my account for all departments
          </Button>
          <Button
            appearance="primary"
            isDisabled={saving || !dirty}
            onClick={() => void save()}
          >
            {saving ? "Saving…" : "Save mapping"}
          </Button>
        </Inline>
      </Stack>
    </Panel>
  );
}
