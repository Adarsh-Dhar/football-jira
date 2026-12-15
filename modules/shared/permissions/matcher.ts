// Permission matching with wildcard support.
//
// Permissions are dot-separated segments. A granted permission
// string matches a required permission when:
//   - it is exactly equal, or
//   - it is "*" (superuser), or
//   - it is a wildcard pattern:
//       * "squad.*" matches "squad.players.read" - a TRAILING "*"
//         segment consumes one or more remaining segments;
//       * "injury.*.read" matches "injury.clearances.read" - a "*"
//         segment in any other position matches exactly one
//         segment of any value.
//
// Wildcards only ever align on dot boundaries, so "squad*" never
// matches "squadball.x" and "injury.*.read" never matches
// "injury.a.b.read" (the middle "*" is a single segment).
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

  const g = granted.split(".");
  const r = required.split(".");

  if (g[g.length - 1] === "*") {
    // Trailing wildcard: the literal head must match a strict
    // prefix of the required segments, and the "*" consumes at
    // least one further segment ("squad.*" does not match "squad").
    const head = g.slice(0, -1);
    if (r.length <= head.length) {
      return false;
    }
    return head.every((seg, i) => seg === "*" || seg === r[i]);
  }

  if (g.length !== r.length) {
    return false;
  }
  return g.every((seg, i) => seg === "*" || seg === r[i]);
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
