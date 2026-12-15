// Reference role -> permission bundles.
//
// The identity provider (Forge membership roles/permissions stored
// on platform_forge_user_access) remains the authority; this map is
// the canonical DEFAULT a club expects when an administrator grants
// a role without explicit permission strings, and the vocabulary the
// frontend uses to decide what to render. It is deliberately
// conservative: viewers get reads only, and every confidential
// class stays behind its restricted.* permission.
import type { ConfidentialClass } from "./actions.ts";
import { restrictedFieldPermission } from "./actions.ts";

export const CLUB_ROLE_NAMES = [
  "admin",
  "staff",
  "coach",
  "medical",
  "finance",
  "media",
  "viewer",
] as const;

export type ClubRoleName = (typeof CLUB_ROLE_NAMES)[number];

const CONFIDENTIAL_DOMAINS: ReadonlyArray<{
  domain: string;
  classes: readonly ConfidentialClass[];
}> = [
  { domain: "medical", classes: ["clinical", "welfare"] },
  { domain: "injury", classes: ["clinical"] },
  { domain: "academy", classes: ["safeguarding", "personal"] },
  { domain: "welfare", classes: ["welfare", "personal"] },
  { domain: "hr", classes: ["employment", "personal"] },
  { domain: "finance", classes: ["financial"] },
  { domain: "contracts", classes: ["employment", "financial"] },
  { domain: "discipline", classes: ["personal"] },
];

function restrictedReads(
  domain: string,
  classes: readonly ConfidentialClass[],
): string[] {
  return classes.map((cls) => restrictedFieldPermission(domain, cls));
}

/**
 * Default permission patterns per role. "*" is only ever granted to
 * admin. Domain wildcards ("squad.*") keep bundles readable; the
 * matcher expands them.
 */
export const DEFAULT_ROLE_PERMISSIONS: Record<
  ClubRoleName,
  readonly string[]
> = {
  admin: ["*"],
  staff: [
    "squad.*",
    "fixture.*",
    "injury.*",
    "medical.*",
    "coaching.*",
    "tactical.*",
    "performance.*",
    "ctr.*",
    "recruit.*",
    "fin.*",
    ...CONFIDENTIAL_DOMAINS.flatMap((d) =>
      restrictedReads(d.domain, d.classes),
    ),
  ],
  coach: [
    "squad.players.read",
    "squad.squads.read",
    "squad.availability.read",
    "squad.selections.*",
    "fixture.*",
    "injury.*.read",
    "injury.clearances.read",
    "coaching.*",
    "tactical.*",
    "performance.*.read",
  ],
  medical: [
    "squad.players.read",
    "squad.availability.*",
    "injury.*",
    "medical.*",
    ...restrictedReads("medical", ["clinical", "welfare"]),
    ...restrictedReads("injury", ["clinical"]),
    ...restrictedReads("welfare", ["welfare", "personal"]),
  ],
  finance: [
    "squad.players.read",
    "fin.*",
    "ctr.contracts.*",
    "ctr.transfers.*",
    ...restrictedReads("finance", ["financial"]),
    ...restrictedReads("contracts", ["financial", "employment"]),
    ...restrictedReads("hr", ["employment"]),
  ],
  media: [
    "media.*",
    "mktg.*",
    "ppr.*",
    "club-events.*",
    "squad.players.read",
  ],
  viewer: [
    "squad.players.read",
    "fixture.*.read",
    "injury.*.read",
    "coaching.*.read",
  ],
};

/**
 * Expand role names into the union of their default permission
 * patterns. Unknown roles contribute nothing - callers must still
 * enforce whatever permissions the membership row actually stores.
 */
export function permissionsForRoles(
  roles: readonly string[] | null | undefined,
): string[] {
  const out = new Set<string>();
  for (const role of roles ?? []) {
    const bundle = DEFAULT_ROLE_PERMISSIONS[role as ClubRoleName];
    if (bundle) {
      for (const p of bundle) out.add(p);
    }
  }
  return [...out];
}
