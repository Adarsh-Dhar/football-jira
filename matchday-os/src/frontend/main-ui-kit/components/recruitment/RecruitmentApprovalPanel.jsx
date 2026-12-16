import React, { useState } from "react";
import {
  Box,
  Button,
  Inline,
  SectionMessage,
  Stack,
  Text,
  Textfield,
} from "@forge/react";

import { apiRequest } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {
  Field,
  LoadingOrError,
  Panel,
  formatDate,
  normaliseError,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";

const APPROVALS_PATH =
  "/modules/recruitment-scouting-talent-identification/approvals";

/**
 * RecruitmentApprovalPanel lists recruitment approvals for a
 * candidate and records decisions. Approvals stay pending until a
 * user with the approvals.approve permission explicitly approves
 * or rejects - nothing executes automatically.
 */
export default function RecruitmentApprovalPanel({ targetId, onChanged }) {
  const approvals = useApiList(APPROVALS_PATH, { pageSize: 200 });
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const forTarget = approvals.items.filter(
    (a) => !targetId || a.targetId === targetId,
  );

  async function run(fn) {
    setBusy("run");
    setError("");
    try {
      await fn();
      approvals.reload();
      onChanged?.();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  async function create() {
    await run(async () => {
      await apiRequest(APPROVALS_PATH, {
        method: "POST",
        body: {
          title: title.trim(),
          ...(targetId ? { targetId } : {}),
        },
      });
      setTitle("");
    });
  }

  async function decide(id, action) {
    await run(async () => {
      await apiRequest(`${APPROVALS_PATH}/${encodeURIComponent(id)}/${action}`, {
        method: "POST",
      });
    });
  }

  return (
    <Panel
      title="Recruitment approvals"
      subtitle="Sign-off decisions for this candidate. Pending until decided."
    >
      <LoadingOrError loading={approvals.loading} error={approvals.error} />
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}

      {forTarget.length === 0 && !approvals.loading ? (
        <Text size="small" color="color.text.subtle">
          No approvals for this candidate yet.
        </Text>
      ) : (
        <Stack space="space.100">
          {forTarget.map((a) => (
            <Box key={a.id} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center" shouldWrap>
                <Stack space="space.050">
                  <Text size="small" weight="semibold">
                    {safeText(a.title, 60)}
                  </Text>
                  <Text size="small" color="color.text.subtle">
                    {formatDate(a.createdAt)}
                    {a.decidedAt ? ` · decided ${formatDate(a.decidedAt)}` : ""}
                  </Text>
                </Stack>
                <Inline space="space.100" alignBlock="center">
                  <StatusBadge status={a.status} />
                  {a.status === "pending" ? (
                    <>
                      <Button
                        appearance="primary"
                        isDisabled={busy !== ""}
                        onClick={() => void decide(a.id, "approve")}
                      >
                        Approve
                      </Button>
                      <Button
                        isDisabled={busy !== ""}
                        onClick={() => void decide(a.id, "reject")}
                      >
                        Reject
                      </Button>
                    </>
                  ) : null}
                </Inline>
              </Inline>
            </Box>
          ))}
        </Stack>
      )}

      <Box xcss={softPanelStyles}>
        <Inline shouldWrap space="space.200" alignBlock="end">
          <Box style={{ minWidth: 240 }}>
            <Field label="New approval title">
              <Textfield
                value={title}
                placeholder="e.g. Sign player - medical & contract sign-off"
                onChange={(e) => setTitle(e.target.value)}
              />
            </Field>
          </Box>
          <Button
            appearance="primary"
            isDisabled={busy !== "" || !title.trim()}
            onClick={() => void create()}
          >
            {busy === "run" ? "Saving…" : "Request approval"}
          </Button>
        </Inline>
      </Box>
    </Panel>
  );
}
