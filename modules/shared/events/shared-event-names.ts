// Canonical event names published by the shared operations module
// itself (shared_event_outbox). Feature modules have their own
// event-names.ts; the shared layer keeps its names here so the
// generated event catalog can include them.
export const SHARED_EVENT_NAMES = {
  approval: {
    requested: "shared.approval.requested",
    approved: "shared.approval.approved",
    rejected: "shared.approval.rejected",
    cancelled: "shared.approval.cancelled",
    stepDecided: "shared.approval.step_decided",
  },
} as const;
