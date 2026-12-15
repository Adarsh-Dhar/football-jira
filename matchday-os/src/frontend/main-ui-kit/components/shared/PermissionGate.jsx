import React from "react";
import { SectionMessage, Text } from "@forge/react";

import { canPerform } from "../../workflows/permissions";

/**
 * PermissionGate renders its children only when the active club roles
 * permit the action. When hidden, it can optionally explain why so the
 * user understands a missing button is a permission decision, not a
 * bug. The backend still enforces the real permission on every call.
 */
export default function PermissionGate({
  resourceKey,
  action = "create",
  roles = [],
  children,
  fallback = null,
}) {
  if (canPerform(resourceKey, action, roles)) {
    return <>{children}</>;
  }
  if (fallback) return <>{fallback}</>;
  return (
    <Text color="color.text.subtle" size="small">
      You do not have permission to perform this action.
    </Text>
  );
}
