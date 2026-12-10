export const WELF_EVENT_NAMES = {
  careerDevelopment: {
    created: "welf.career_development.created",
    updated: "welf.career_development.updated",
    active: "welf.career_development.active",
    completed: "welf.career_development.completed",
  },
  checkIns: {
    created: "welf.check_ins.created",
    updated: "welf.check_ins.updated",
    scheduled: "welf.check_ins.scheduled",
    completed: "welf.check_ins.completed",
    missed: "welf.check_ins.missed",
  },
  counsellingAppointments: {
    created: "welf.counselling_appointments.created",
    updated: "welf.counselling_appointments.updated",
    scheduled: "welf.counselling_appointments.scheduled",
    attended: "welf.counselling_appointments.attended",
    cancelled: "welf.counselling_appointments.cancelled",
  },
  familySupport: {
    created: "welf.family_support.created",
    updated: "welf.family_support.updated",
    requested: "welf.family_support.requested",
    in_progress: "welf.family_support.in_progress",
    done: "welf.family_support.done",
  },
  financialEducation: {
    created: "welf.financial_education.created",
    updated: "welf.financial_education.updated",
  },
  grievances: {
    created: "welf.grievances.created",
    updated: "welf.grievances.updated",
    received: "welf.grievances.received",
    under_review: "welf.grievances.under_review",
    resolved: "welf.grievances.resolved",
    closed: "welf.grievances.closed",
  },
  languageSupport: {
    created: "welf.language_support.created",
    updated: "welf.language_support.updated",
    active: "welf.language_support.active",
    completed: "welf.language_support.completed",
  },
  profiles: {
    created: "welf.profiles.created",
    updated: "welf.profiles.updated",
    active: "welf.profiles.active",
    closed: "welf.profiles.closed",
  },
  relocationAssistance: {
    created: "welf.relocation_assistance.created",
    updated: "welf.relocation_assistance.updated",
    planned: "welf.relocation_assistance.planned",
    in_progress: "welf.relocation_assistance.in_progress",
    complete: "welf.relocation_assistance.complete",
  },
  retirementTransition: {
    created: "welf.retirement_transition.created",
    updated: "welf.retirement_transition.updated",
    planned: "welf.retirement_transition.planned",
    active: "welf.retirement_transition.active",
    completed: "welf.retirement_transition.completed",
  },
  supportRequests: {
    created: "welf.support_requests.created",
    updated: "welf.support_requests.updated",
    received: "welf.support_requests.received",
    assigned: "welf.support_requests.assigned",
    in_progress: "welf.support_requests.in_progress",
    closed: "welf.support_requests.closed",
  },
  workloadConcerns: {
    created: "welf.workload_concerns.created",
    updated: "welf.workload_concerns.updated",
    flagged: "welf.workload_concerns.flagged",
    acknowledged: "welf.workload_concerns.acknowledged",
    closed: "welf.workload_concerns.closed",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type WelfEventName =
  DeepValueOf<typeof WELF_EVENT_NAMES>;
