// DEV ONLY - static bearer token for local curl testing. Never ship to production.
// Wires a token verifier + allow-all permission check into every module (each module has its own copy of the auth middleware).
import type { AuthPrincipal } from "./features/injury-management-rehabilitation/middleware/authenticate.ts";
import { verifyForgePrincipal } from "./forge/forge-principal.ts";
import { hasPermission } from "./shared/permissions/index.ts";

import * as m0 from "./features/academy-youth-development/middleware/index.ts";
import * as m1 from "./features/ai-football-operations-intelligence/middleware/index.ts";
import * as m2 from "./features/ai-manager-automation/middleware/index.ts";
import * as m3 from "./features/change-impact-engine/middleware/index.ts";
import * as m4 from "./features/club-command-centre/middleware/index.ts";
import * as m5 from "./features/club-ethics-conduct-compliance/middleware/index.ts";
import * as m6 from "./features/club-events-hospitality-community-engagement/middleware/index.ts";
import * as m7 from "./features/club-knowledge-standard-operating-procedures/middleware/index.ts";
import * as m8 from "./features/club-structure-hierarchy-governance/middleware/index.ts";
import * as m9 from "./features/coaching-training-management/middleware/index.ts";
import * as m10 from "./features/communication-internal-collaboration/middleware/index.ts";
import * as m11 from "./features/contracts-transfers-registration/middleware/index.ts";
import * as m12 from "./features/cross-department-dependency-engine/middleware/index.ts";
import * as m13 from "./features/department-management/middleware/index.ts";
import * as m14 from "./features/facilities-infrastructure-maintenance/middleware/index.ts";
import * as m15 from "./features/finance-budgets-club-expenditure/middleware/index.ts";
import * as m16 from "./features/fixture-matchweek-manager/middleware/index.ts";
import * as m17 from "./features/injury-management-rehabilitation/middleware/index.ts";
import * as m18 from "./features/kit-equipment-management/middleware/index.ts";
import * as m19 from "./features/match-officials-competition-administration/middleware/index.ts";
import * as m20 from "./features/matchday-operations-incident-centre/middleware/index.ts";
import * as m21 from "./features/media-communications-management/middleware/index.ts";
import * as m22 from "./features/media-marketing-club-communications/middleware/index.ts";
import * as m23 from "./features/medical-performance-coordination/middleware/index.ts";
import * as m24 from "./features/nutrition-catering-management/middleware/index.ts";
import * as m25 from "./features/player-discipline-fines-behaviour-management/middleware/index.ts";
import * as m26 from "./features/player-performance-sports-science/middleware/index.ts";
import * as m27 from "./features/player-pr-personal-branding-reputation/middleware/index.ts";
import * as m28 from "./features/player-relations-management/middleware/index.ts";
import * as m29 from "./features/player-welfare-personal-support/middleware/index.ts";
import * as m30 from "./features/recruitment-scouting-talent-identification/middleware/index.ts";
import * as m31 from "./features/season-planning-long-term-strategy/middleware/index.ts";
import * as m32 from "./features/security-safety-risk-management/middleware/index.ts";
import * as m33 from "./features/squad-player-coordination/middleware/index.ts";
import * as m34 from "./features/staff-management-human-resources/middleware/index.ts";
import * as m35 from "./features/suspension-player-eligibility-management/middleware/index.ts";
import * as m36 from "./features/tactical-strategy-decision-management/middleware/index.ts";
import * as m37 from "./features/team-culture-social-activities-team-bonding/middleware/index.ts";
import * as m38 from "./features/travel-accommodation-relocation/middleware/index.ts";
import * as m39 from "./features/travel-logistics-management/middleware/index.ts";

export const DEV_CLUB_ID = process.env.DEV_CLUB_ID ?? "11111111-1111-4111-8111-111111111111";
export const DEV_TOKEN = process.env.DEV_TOKEN ?? "dev-token";

const principal: AuthPrincipal = { userId: "33333333-3333-4333-8333-333333333333", clubId: DEV_CLUB_ID, clubIds: [DEV_CLUB_ID], roles: ["admin"], permissions: ["academy.players.read", "academy.players.manage", "academy.guardians.read", "academy.guardians.manage", "academy.consents.read", "academy.consents.manage"] };

const mods = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m14, m15, m16, m17, m18, m19, m20, m21, m22, m23, m24, m25, m26, m27, m28, m29, m30, m31, m32, m33, m34, m35, m36, m37, m38, m39];

const developmentPrincipal: AuthPrincipal = {
  ...principal,
  permissions: ["*"],
};

// Lets the Jira staff-invite flow be exercised with curl: invites
// addressed to this account id can be accepted by the dev token.
const devAccountIdentity = {
  atlassianAccountId:
    process.env.DEV_ACCOUNT_ID ?? "dev-atlassian-account",
};

const devAuthAllowed =
  process.env.NODE_ENV !== "production" &&
  process.env.ALLOW_DEV_AUTH === "true";

// Server-to-server token used only by the in-process MCP endpoint
// (modules/mcp/server.ts) to call module routes over loopback. It is
// never accepted from the public internet: the /mcp route itself is
// gated by MCP_ACCESS_TOKEN, and this verifier path is disabled in
// production regardless.
const mcpInternalToken =
  process.env.NODE_ENV !== "production"
    ? process.env.MCP_INTERNAL_TOKEN
    : undefined;

for (const module of mods) {
  module.configureAuthentication({
    async verify(token: string) {
      // Local curl authentication is opt-in.
      // Never enable it on a publicly exposed server.
      if (devAuthAllowed && token === DEV_TOKEN) {
        return { ...developmentPrincipal, ...devAccountIdentity };
      }

      if (mcpInternalToken && token === mcpInternalToken) {
        return { ...developmentPrincipal, ...devAccountIdentity };
      }

      // All Forge requests must pass FIT verification
      // and internal user/club mapping. An invalid FIT
      // resolves to null so the module middleware answers 401.
      // Database and mapping errors propagate as server errors.
      return verifyForgePrincipal(token);
    },
  });

  module.configureAuthorization(
    (
      auth: AuthPrincipal,
      permission: string,
    ) => {
      // Shared matcher: exact grants, "*", and prefix wildcards
      // like "squad.*" all work, so role bundles stay compact.
      return hasPermission(auth.permissions, permission);
    },
  );

  module.configureClubAccess(
    (
      auth: AuthPrincipal,
      clubId: string,
    ) => {
      // Roles and permissions on the principal belong to the
      // persisted ACTIVE club selection only. Letting a request
      // target any other membership via x-club-id would apply the
      // wrong club's grants, so the requested club must be the
      // active one. Switching clubs goes through
      // POST /forge/club/active first.
      return auth.clubId === clubId;
    },
  );
}

if (devAuthAllowed) {
  console.warn(
    "[dev-auth] development-only authentication is enabled",
  );
}
