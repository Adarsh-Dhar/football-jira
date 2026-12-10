export const COMMS_EVENT_NAMES = {
  acknowledgements: {
    created: "comms.acknowledgements.created",
    updated: "comms.acknowledgements.updated",
    pending: "comms.acknowledgements.pending",
    acknowledged: "comms.acknowledgements.acknowledged",
  },
  actionItems: {
    created: "comms.action_items.created",
    updated: "comms.action_items.updated",
    open: "comms.action_items.open",
    done: "comms.action_items.done",
    cancelled: "comms.action_items.cancelled",
  },
  announcements: {
    created: "comms.announcements.created",
    updated: "comms.announcements.updated",
    draft: "comms.announcements.draft",
    approved: "comms.announcements.approved",
    published: "comms.announcements.published",
  },
  escalations: {
    created: "comms.escalations.created",
    updated: "comms.escalations.updated",
    open: "comms.escalations.open",
    acknowledged: "comms.escalations.acknowledged",
    resolved: "comms.escalations.resolved",
  },
  meetings: {
    created: "comms.meetings.created",
    updated: "comms.meetings.updated",
    scheduled: "comms.meetings.scheduled",
    held: "comms.meetings.held",
    cancelled: "comms.meetings.cancelled",
  },
  messageThreads: {
    created: "comms.message_threads.created",
    updated: "comms.message_threads.updated",
    open: "comms.message_threads.open",
    closed: "comms.message_threads.closed",
  },
  sharedDocuments: {
    created: "comms.shared_documents.created",
    updated: "comms.shared_documents.updated",
    active: "comms.shared_documents.active",
    archived: "comms.shared_documents.archived",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type CommsEventName =
  DeepValueOf<typeof COMMS_EVENT_NAMES>;
