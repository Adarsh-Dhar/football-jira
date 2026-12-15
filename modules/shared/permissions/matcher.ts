// Permission matching with wildcard support.
//
// A granted permission string matches a required permission when:
//   - it is exactly equal, or
//   - it is "*" (superuser), or
//   - it is a prefix wildcard: "squad.*" matches "squad.players.read",
//     "squad.players.*" matches "squad.players.read".
//
// Wildcards only extend FORWARD from a dot boundary, so "squad*"
// never matches "squadball.x".
export function permissionMatches(
  granted: string,
  required: string,
): boolean {
  if (granted === "*" || granted === required) {
    return true;
  }
  // Confidential classes ("<domain>.restricted.<class>.<action>")
  // are never unlocked by a broad domain wildcard: "medical.*"
  // must not imply "medical.restricted.clinical.read". A grant
  // only reaches a restricted permission when it names the
  // "restricted" segment itself (exact string or a wildcard
  // like "medical.restricted.*") or is the superuser "*".
  if (
    required.includes(".restricted.") &&
    !granted.includes("restricted")
  ) {
    return false;
  }
  if (!granted.endsWith("*")) {
    return false;
  }
  const prefix = granted.slice(0, -1);
  if (!prefix.endsWith(".")) {
    return false;
  }
  return required.startsWith(prefix);
}

/** True when ANY granted permission satisfies the requirement. */
export function hasPermission(
  granted: readonly string[] | null | undefined,
  required: string,
): boolean {
  return (granted ?? []).some((g) => permissionMatches(g, required));
}

/** True when ALL requirements are satisfied. */
export function hasAllPermissions(
  granted: readonly string[] | null | undefined,
  required: readonly string[],
): boolean {
  return required.every((r) => hasPermission(granted, r));
}

/**
 * Delegation check for membership administration: a grantor may only
 * hand out permissions they effectively hold themselves. Pass the
 * grantor's EFFECTIVE permissions (role defaults union explicit
 * grants) and the requested permissions likewise expanded.
 *
 * "*" short-circuits only when the grantor actually holds it.
 */
export function canDelegatePermissions(
  grantorPermissions: readonly string[] | null | undefined,
  requestedPermissions: readonly string[] | null | undefined,
): boolean {
  const granted = grantorPermissions ?? [];
  if (granted.includes("*")) {
    return true;
  }
  return (requestedPermissions ?? []).every((requested) =>
    hasPermission(granted, requested),
  );
}
