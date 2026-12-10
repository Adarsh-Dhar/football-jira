export const SOP_EVENT_NAMES = {
  acknowledgements: {
    created: "sop.acknowledgements.created",
    updated: "sop.acknowledgements.updated",
  },
  checklists: {
    created: "sop.checklists.created",
    updated: "sop.checklists.updated",
    draft: "sop.checklists.draft",
    active: "sop.checklists.active",
    retired: "sop.checklists.retired",
  },
  documentVersions: {
    created: "sop.document_versions.created",
    updated: "sop.document_versions.updated",
  },
  documents: {
    created: "sop.documents.created",
    updated: "sop.documents.updated",
    draft: "sop.documents.draft",
    in_review: "sop.documents.in_review",
    published: "sop.documents.published",
    retired: "sop.documents.retired",
  },
  procedures: {
    created: "sop.procedures.created",
    updated: "sop.procedures.updated",
    draft: "sop.procedures.draft",
    active: "sop.procedures.active",
    retired: "sop.procedures.retired",
  },
  templates: {
    created: "sop.templates.created",
    updated: "sop.templates.updated",
    draft: "sop.templates.draft",
    active: "sop.templates.active",
    retired: "sop.templates.retired",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type SopEventName =
  DeepValueOf<typeof SOP_EVENT_NAMES>;
