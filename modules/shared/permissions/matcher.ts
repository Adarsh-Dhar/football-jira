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
