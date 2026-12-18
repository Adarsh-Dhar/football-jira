// Unsaved-form draft preservation.
//
// AreaShell no longer force-remounts sections, but navigating between
// areas still unmounts the active page. Rather than keeping every heavy
// page mounted, form values are written to this store as the user
// types. The key is scoped by club, user, resource and record so a
// draft can never leak across clubs, users or records.
//
// Lifecycle:
//   - FormRenderer saves its values here on every change.
//   - On mount the draft (if any) is restored instead of defaults.
//   - A successful submit clears the draft.
//   - Closing/cancelling the form warns before discarding.
//
// The store is in-memory for the lifetime of the Forge webview session;
// it is intentionally NOT persisted to disk or backend storage, so
// drafts never outlive the session and never touch club data.

import { getActiveAccountId, getActiveClubId } from "../../api";

const drafts = new Map();

/**
 * Builds the storage key for one form instance.
 * `scope` distinguishes multiple forms over the same resource
 * (e.g. create vs a named workflow form).
 */
export function draftKey({ scope, resource, recordId }) {
  const club = getActiveClubId() || "no-club";
  const user = getActiveAccountId() || "anonymous";
  const res = resource || scope || "form";
  const rec = recordId ? String(recordId) : "new";
  return `${club}|${user}|${res}|${rec}`;
}

export function saveDraft(key, values) {
  if (!key) return;
  // Empty strings are meaningful form values (for example, a user who
  // deliberately cleared an edit-form field). Only absent values are
  // dropped; an object with no defined values at all means "no draft".
  const entries = Object.entries(values || {}).filter(
    ([, value]) => value !== undefined,
  );
  if (!entries.length) {
    drafts.delete(key);
    return;
  }
  drafts.set(key, { values: Object.fromEntries(entries), savedAt: Date.now() });
}

export function readDraft(key) {
  const draft = drafts.get(key);
  return draft ? draft.values : null;
}

export function hasDraft(key) {
  return drafts.has(key);
}

export function clearDraft(key) {
  drafts.delete(key);
}
