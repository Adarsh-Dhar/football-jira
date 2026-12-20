import React, { useEffect, useRef, useState } from "react";
import ForgeReconciler, {
  Box,
  Button,
  Heading,
  Inline,
  Label,
  Lozenge,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Text,
  Textfield,
  xcss,
} from "@forge/react";

import {
  apiRequest,
  setActiveAccountId,
  setActiveClubId,
} from "./api";

import AreaShell from "./components/navigation/AreaShell";
import ClubMembersPanel from "./components/configuration/ClubMembersPanel";
import EvaluationTemplatesPanel from "./components/configuration/EvaluationTemplatesPanel";
import ScoutAccountsPanel from "./components/recruitment/ScoutAccountsPanel";

const API = {
  bootstrap: "/forge/bootstrap",
};

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

function normaliseError(error) {
  if (error?.status === 401) return "Your Forge session could not be verified. Refresh Jira and reopen SCOUT DESK.";
  if (error?.status === 403) return "Your SCOUT DESK account does not have permission to access this information.";
  if (error?.status === 404) return "This backend resource is not available at the requested endpoint.";
  if (error?.status >= 500) return "The backend encountered an error. Check the backend logs and try again.";
  return error?.message || "An unexpected error occurred.";
}

const App = () => {
  // Navigation: primary areas -> sections. `viewId`/`ctx` let search
  // results and record links open a specific view or record.
  const [nav, setNav] = useState({ areaId: "dashboard", sectionId: "overview", viewId: null, ctx: {} });
  function go(areaId, sectionId, viewId = null, ctx = {}) {
    setNav({ areaId, sectionId, viewId, ctx });
  }
  const [retryCount, setRetryCount] = useState(0);
  const [status, setStatus] = useState("Connecting to SCOUT DESK…");
  const [bootstrap, setBootstrap] = useState(null);
  const [activeClub, setActiveClub] = useState(null);
  const [bootError, setBootError] = useState("");
  // Incremented on every club switch so in-flight responses that
  // belong to a previous club can be discarded by child views.
  const clubEpoch = useRef(0);

  const [linkMode, setLinkMode] = useState("new");
  const [linkClubId, setLinkClubId] = useState("");
  const [linkClubName, setLinkClubName] = useState("");
  const [linking, setLinking] = useState(false);
  const [linkError, setLinkError] = useState("");

  const [clubNameDraft, setClubNameDraft] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [renameMessage, setRenameMessage] = useState("");
  // Bumped when club membership or staff records change so the
  // scout-account panel (which lists both) refetches its options.
  const [memberDataVersion, setMemberDataVersion] = useState(0);

  /**
   * Switching clubs clears every piece of club-specific UI state
   * BEFORE anything is fetched, so no record from the previous club
   * can remain visible, selected or editable.
   */
  async function switchClub(club) {
    if (!club || club.clubId === activeClub?.clubId) return;
    clubEpoch.current += 1;
    setBootError("");
    setClubNameDraft("");
    setRenameMessage("");
    setStatus("Switching club…");
    setActiveClub(club);
    setActiveClubId(club.clubId);
    // Persist the selection server-side so the backend's active-club
    // principal (roles/permissions) matches on the next request.
    // Requests still carry x-club-id, but the persisted selection is
    // what authorises them.
    try {
      const context = await apiRequest("/forge/club/active", {
        method: "POST",
        body: { clubId: club.clubId },
      });
      if (context?.clubs) {
        setBootstrap((current) => ({ ...(current || {}), ...context }));
      }
    } catch (error) {
      setStatus(`Club switched locally; server-side selection failed: ${normaliseError(error)}`);
    }
    setStatus(`Switched to ${club.clubName}.`);
  }

  /** Accept a pending club invitation while already provisioned. */
  async function joinInvitedClub(invitation) {
    setLinking(true);
    setLinkError("");
    try {
      const context = await apiRequest("/forge/claim-club", {
        method: "POST",
        skipClubContext: true,
        body: {
          clubId: invitation.clubId,
          invitationId: invitation.invitationId,
        },
      });
      setBootstrap(context);
      const memberships = context.clubs || [];
      const club =
        memberships.find((item) => item.clubId === context.activeClubId) ||
        memberships.find((item) => item.clubId === invitation.clubId) ||
        memberships[0];
      if (club) {
        setActiveClub(club);
        setActiveClubId(club.clubId);
      }
      setStatus(`Joined ${invitation.clubName}.`);
    } catch (error) {
      setLinkError(normaliseError(error));
    } finally {
      setLinking(false);
    }
  }

  async function claimClub() {
    setLinking(true);
    setLinkError("");

    try {
      const context = await apiRequest("/forge/claim-club", {
        method: "POST",
        skipClubContext: true,
        body:
          linkMode === "existing" && linkClubId
            ? { clubId: linkClubId, invitationId: (bootstrap?.directory || []).find((item) => item.clubId === linkClubId)?.invitationId }
            : { name: linkClubName },
      });

      setBootstrap(context);

      const memberships = context.clubs || [];
      const club =
        memberships.find((item) => item.clubId === context.activeClubId) ||
        memberships[0];

      if (club) {
        setActiveClub(club);
        setActiveClubId(club.clubId);
      }
    } catch (error) {
      setLinkError(normaliseError(error));
    } finally {
      setLinking(false);
    }
  }

  async function renameClub() {
    const name = clubNameDraft.trim();
    if (!name || !activeClub) return;

    setRenaming(true);
    setRenameMessage("");

    try {
      const result = await apiRequest("/forge/club", {
        method: "PATCH",
        body: { name },
      });

      const newName = result?.club?.name || name;

      setActiveClub((current) =>
        current ? { ...current, clubName: newName } : current,
      );
      setBootstrap((current) =>
        current
          ? {
              ...current,
              clubs: (current.clubs || []).map((club) =>
                club.clubId === activeClub.clubId
                  ? { ...club, clubName: newName }
                  : club,
              ),
            }
          : current,
      );
      setClubNameDraft("");
      setRenameMessage("Club name updated.");
    } catch (error) {
      setRenameMessage(normaliseError(error));
    } finally {
      setRenaming(false);
    }
  }

  useEffect(() => {
    let alive = true;

    async function initialise() {
      try {
        setActiveClubId(null);
        setStatus("Verifying your Atlassian identity…");
        const context = await apiRequest(API.bootstrap, {
          skipClubContext: true,
        });
        if (!alive) return;
        setBootstrap(context);
        setActiveAccountId(context.accountId);

        const memberships = context.clubs || [];
        if (!memberships.length) {
          setStatus("Your Atlassian account is verified but has not been assigned to a SCOUT DESK club.");
          return;
        }

        const club = memberships.find((item) => item.clubId === context.activeClubId) || memberships[0];
        setActiveClub(club);
        setActiveClubId(club.clubId);
        setStatus("Connected to SCOUT DESK");
      } catch (error) {
        if (!alive) return;
        setBootError(normaliseError(error));
        setStatus(normaliseError(error));
      }
    }

    void initialise();
    return () => { alive = false; };
  }, [retryCount]);

  function renderSettings() {
    return (
      <Stack space="space.250">
        <Stack space="space.050">
          <Heading as="h2">Connection & access</Heading>
          <Text color="color.text.subtle">Verified Forge identity, active club membership and backend connection details.</Text>
        </Stack>
        <Box xcss={panelStyles}>
          <Stack space="space.150">
            <Inline spread="space-between" alignBlock="center">
              <Heading as="h3">Backend connection</Heading>
              <Lozenge appearance={activeClub ? "success" : "removed"}>{activeClub ? "Connected" : "Not connected"}</Lozenge>
            </Inline>
            <Inline spread="space-between"><Text color="color.text.subtle">Application</Text><Text weight="medium">SCOUT DESK</Text></Inline>
            <Inline spread="space-between"><Text color="color.text.subtle">Forge account</Text><Text weight="medium">{bootstrap?.accountId || "—"}</Text></Inline>
            <Inline spread="space-between"><Text color="color.text.subtle">Jira Cloud ID</Text><Text weight="medium">{bootstrap?.cloudId || "—"}</Text></Inline>
            <Inline spread="space-between"><Text color="color.text.subtle">Installation</Text><Text weight="medium">{bootstrap?.installationId || "—"}</Text></Inline>
            <Inline spread="space-between"><Text color="color.text.subtle">Active club</Text><Text weight="medium">{activeClub?.clubName || "—"}</Text></Inline>
            <Inline spread="space-between"><Text color="color.text.subtle">Club reference</Text><Text weight="medium">{activeClub?.clubId || "—"}</Text></Inline>
            <Inline spread="space-between"><Text color="color.text.subtle">Club role(s)</Text><Text weight="medium">{(activeClub?.roles || []).join(", ") || "Not assigned"}</Text></Inline>
          </Stack>
        </Box>
        <Box xcss={panelStyles}>
          <Stack space="space.150">
            <Heading as="h3">Accessible clubs</Heading>
            {(bootstrap?.clubs || []).length ? bootstrap.clubs.map((club) => (
              <Inline key={club.clubId} spread="space-between" alignBlock="center">
                <Stack space="space.050">
                  <Text weight="semibold">{club.clubName}</Text>
                  <Text color="color.text.subtle" size="small">{club.clubId}</Text>
                </Stack>
                {activeClub?.clubId === club.clubId ? <Lozenge appearance="success">Active</Lozenge> : <Button appearance="subtle" onClick={() => switchClub(club)}>Switch club</Button>}
              </Inline>
            )) : <Text color="color.text.subtle">No club membership is assigned to this Forge account.</Text>}
          </Stack>
        </Box>
        {activeClub ? (
          <ClubMembersPanel
            onChanged={() => setMemberDataVersion((v) => v + 1)}
          />
        ) : null}
        {activeClub ? <ScoutAccountsPanel key={memberDataVersion} /> : null}
        {activeClub ? (
          <Box xcss={panelStyles}>
            <Stack space="space.150">
              <Inline spread="space-between" alignBlock="center">
                <Heading as="h3">Club profile</Heading>
                {(activeClub?.roles || []).includes("admin") ? (
                  <Lozenge appearance="inprogress">Administrator</Lozenge>
                ) : (
                  <Lozenge appearance="default">Member</Lozenge>
                )}
              </Inline>
              <Inline spread="space-between">
                <Text color="color.text.subtle">Current name</Text>
                <Text weight="medium">{activeClub.clubName}</Text>
              </Inline>
              {(activeClub?.roles || []).includes("admin") ? (
                <>
                  <Label labelFor="club-name-field">Rename club</Label>
                  <Textfield
                    id="club-name-field"
                    value={clubNameDraft}
                    onChange={(event) => setClubNameDraft(event.target.value)}
                    placeholder={activeClub.clubName}
                  />
                  {renameMessage ? (
                    <SectionMessage
                      appearance={
                        renameMessage === "Club name updated."
                          ? "success"
                          : "error"
                      }
                    >
                      {renameMessage}
                    </SectionMessage>
                  ) : null}
                  <Inline>
                    <Button
                      appearance="subtle"
                      isDisabled={renaming || !clubNameDraft.trim()}
                      onClick={() => void renameClub()}
                    >
                      {renaming ? "Saving…" : "Save name"}
                    </Button>
                  </Inline>
                </>
              ) : (
                <Text color="color.text.subtle" size="small">
                  Only a club administrator can rename the club.
                </Text>
              )}
            </Stack>
          </Box>
        ) : null}
        <SectionMessage appearance="information">
          Access to every feature is checked by the backend. A workspace that returns 403 requires an authorised role or permission assignment; the frontend does not bypass those checks.
        </SectionMessage>
      </Stack>
    );
  }

  if (!bootstrap && !bootError) {
    return (
      <Box padding="space.300">
        <Stack space="space.200" alignInline="center">
          <Spinner size="large" />
          <Heading as="h2">SCOUT DESK</Heading>
          <Text color="color.text.subtle">Verifying your Jira identity and connecting to club data…</Text>
        </Stack>
      </Box>
    );
  }

  if (bootstrap?.needsProvisioning) {
    const directory = bootstrap?.directory || [];
    const canSubmit =
      !linking &&
      (linkMode === "existing"
        ? Boolean(linkClubId)
        : linkClubName.trim().length > 0);

    return (
      <Box padding="space.300">
        <Stack space="space.200">
          <Heading as="h1">SCOUT DESK</Heading>
          <SectionMessage appearance="information">
            Your Atlassian account is verified. Create a new club (you will become its administrator), or accept an invitation from an existing club's administrator to join it.
          </SectionMessage>
          <Text color="color.text.subtle">Atlassian account: {bootstrap.accountId}</Text>

          <Box xcss={panelStyles}>
            <Stack space="space.150">
              <Heading as="h3">Create or join a club</Heading>
              {!directory.length ? (
                <Text color="color.text.subtle" size="small">No club has invited this account. To join an existing club, ask its administrator to invite Atlassian account {bootstrap.accountId}.</Text>
              ) : null}

              {directory.length ? (
                <>
                  <Label labelFor="link-mode">Club source</Label>
                  <Select
                    id="link-mode"
                    value={{
                      label:
                        linkMode === "existing"
                          ? "Accept an invitation"
                          : "Create a new club",
                      value: linkMode,
                    }}
                    options={[
                      { label: "Create a new club", value: "new" },
                      { label: "Accept an invitation", value: "existing" },
                    ]}
                    onChange={(option) => {
                      setLinkMode(option?.value || "new");
                      setLinkError("");
                    }}
                  />

                  {linkMode === "existing" ? (
                    <>
                      <Label labelFor="link-club">Club</Label>
                      <Select
                        id="link-club"
                        value={{
                          label:
                            directory.find((club) => club.clubId === linkClubId)?.clubName ||
                            "Choose a club",
                          value: linkClubId,
                        }}
                        options={directory.map((club) => ({
                          label: club.clubName,
                          value: club.clubId,
                        }))}
                        onChange={(option) => setLinkClubId(option?.value || "")}
                      />
                    </>
                  ) : (
                    <>
                      <Label labelFor="link-club-name">Club name</Label>
                      <Textfield
                        id="link-club-name"
                        value={linkClubName}
                        onChange={(event) => setLinkClubName(event.target.value)}
                        placeholder="e.g. Northgate FC"
                      />
                    </>
                  )}
                </>
              ) : (
                <>
                  <Label labelFor="link-club-name">Club name</Label>
                  <Textfield
                    id="link-club-name"
                    value={linkClubName}
                    onChange={(event) => setLinkClubName(event.target.value)}
                    placeholder="e.g. Northgate FC"
                  />
                </>
              )}

              {linkError ? (
                <SectionMessage appearance="error">{linkError}</SectionMessage>
              ) : null}

              <Inline>
                <Button
                  appearance="primary"
                  isDisabled={!canSubmit}
                  onClick={() => void claimClub()}
                >
                  {linking
                    ? "Linking…"
                    : linkMode === "existing"
                      ? "Link club"
                      : "Create & link club"}
                </Button>
              </Inline>
            </Stack>
          </Box>
        </Stack>
      </Box>
    );
  }

  if (bootError && !bootstrap) {
    return (
      <Box padding="space.300">
        <Stack space="space.200">
          <Heading as="h1">SCOUT DESK</Heading>
          <SectionMessage appearance="error">{bootError}</SectionMessage>
          <Button appearance="primary" onClick={() => { setBootError(""); setStatus("Reconnecting…"); setRetryCount((count) => count + 1); }}>Retry connection</Button>
        </Stack>
      </Box>
    );
  }

  return (
    <Box padding="space.300">
      <Stack space="space.250">
        <Inline spread="space-between" alignBlock="center">
          <Stack space="space.025">
            <Heading as="h1">SCOUT DESK</Heading>
            <Text color="color.text.subtle" size="small">FOOTBALL SCOUTING &amp; RECRUITMENT</Text>
          </Stack>
          <Stack space="space.050" alignInline="end">
            <Lozenge appearance={activeClub ? "success" : "removed"}>{activeClub ? "Connected" : "Disconnected"}</Lozenge>
            <Text color="color.text.subtle" size="small">{activeClub?.clubName || "No active club"}</Text>
          </Stack>
        </Inline>

        {bootstrap?.clubs?.length > 1 ? (
          <Inline alignBlock="center" space="space.100">
            <Label labelFor="active-club-select">Active club</Label>
            <Select
              id="active-club-select"
              value={{ label: activeClub?.clubName || "Choose club", value: activeClub?.clubId || "" }}
              options={bootstrap.clubs.map((club) => ({ label: club.clubName, value: club.clubId }))}
              onChange={(option) => {
                const club = bootstrap.clubs.find((item) => item.clubId === option?.value);
                if (club) switchClub(club);
              }}
            />
          </Inline>
        ) : null}

        {(bootstrap?.directory || []).length ? (
          <Inline alignBlock="center" space="space.100">
            <Label labelFor="join-club-select">Club invitations</Label>
            <Select
              id="join-club-select"
              value={{ label: "Join an invited club", value: "" }}
              options={(bootstrap.directory || []).map((invitation) => ({
                label: `${invitation.clubName} (${(invitation.roles || []).join(", ")})`,
                value: invitation.clubId,
              }))}
              onChange={(option) => {
                const invitation = (bootstrap.directory || []).find(
                  (item) => item.clubId === option?.value,
                );
                if (invitation) void joinInvitedClub(invitation);
              }}
            />
          </Inline>
        ) : null}

        <AreaShell
          nav={nav}
          onNavigate={go}
          roles={activeClub?.roles || []}
          clubEpochRef={clubEpoch}
          renderers={{
            settings: renderSettings,
            evaluationTemplates: () => (
              <EvaluationTemplatesPanel roles={activeClub?.roles || []} />
            ),
          }}
        />

        <Inline spread="space-between" alignBlock="center">
          <Text color="color.text.subtle" size="small">{status}</Text>
          <Text color="color.text.subtle" size="small">SCOUT DESK · Connected to your club backend</Text>
        </Inline>
      </Stack>
    </Box>
  );
};

ForgeReconciler.render(<App />);
