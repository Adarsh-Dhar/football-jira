/**
 * communication-internal-collaboration domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// Acknowledgements
export const ACKNOWLEDGEMENTS_STATUSES = [
  "pending",
  "acknowledged",
] as const;
export type AcknowledgementsStatus = (typeof ACKNOWLEDGEMENTS_STATUSES)[number];

export const ACKNOWLEDGEMENTS_STATUS_TRANSITIONS: Record<
  AcknowledgementsStatus,
  readonly string[]
> = {
  "pending": ["acknowledged"],
  "acknowledged": ["pending"],
};

// ActionItems
export const ACTION_ITEMS_STATUSES = [
  "open",
  "done",
  "cancelled",
] as const;
export type ActionItemsStatus = (typeof ACTION_ITEMS_STATUSES)[number];

export const ACTION_ITEMS_STATUS_TRANSITIONS: Record<
  ActionItemsStatus,
  readonly string[]
> = {
  "open": ["done", "cancelled"],
  "done": [],
  "cancelled": [],
};

// Announcements
export const ANNOUNCEMENTS_STATUSES = [
  "draft",
  "approved",
  "published",
] as const;
export type AnnouncementsStatus = (typeof ANNOUNCEMENTS_STATUSES)[number];

export const ANNOUNCEMENTS_STATUS_TRANSITIONS: Record<
  AnnouncementsStatus,
  readonly string[]
> = {
  "draft": ["approved", "published"],
  "approved": ["draft", "published"],
  "published": ["draft", "approved"],
};

// Escalations
export const ESCALATIONS_STATUSES = [
  "open",
  "acknowledged",
  "resolved",
] as const;
export type EscalationsStatus = (typeof ESCALATIONS_STATUSES)[number];

export const ESCALATIONS_STATUS_TRANSITIONS: Record<
  EscalationsStatus,
  readonly string[]
> = {
  "open": ["acknowledged", "resolved"],
  "acknowledged": ["open", "resolved"],
  "resolved": [],
};

// Meetings
export const MEETINGS_STATUSES = [
  "scheduled",
  "held",
  "cancelled",
] as const;
export type MeetingsStatus = (typeof MEETINGS_STATUSES)[number];

export const MEETINGS_STATUS_TRANSITIONS: Record<
  MeetingsStatus,
  readonly string[]
> = {
  "scheduled": ["held", "cancelled"],
  "held": ["scheduled", "cancelled"],
  "cancelled": [],
};

// MessageThreads
export const MESSAGE_THREADS_STATUSES = [
  "open",
  "closed",
] as const;
export type MessageThreadsStatus = (typeof MESSAGE_THREADS_STATUSES)[number];

export const MESSAGE_THREADS_STATUS_TRANSITIONS: Record<
  MessageThreadsStatus,
  readonly string[]
> = {
  "open": ["closed"],
  "closed": [],
};

// SharedDocuments
export const SHARED_DOCUMENTS_STATUSES = [
  "active",
  "archived",
] as const;
export type SharedDocumentsStatus = (typeof SHARED_DOCUMENTS_STATUSES)[number];

export const SHARED_DOCUMENTS_STATUS_TRANSITIONS: Record<
  SharedDocumentsStatus,
  readonly string[]
> = {
  "active": ["archived"],
  "archived": [],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
