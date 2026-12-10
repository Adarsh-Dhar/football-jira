export const DEPARTMENT_EVENT_NAMES = {
  departments: {
    created: "dept.department.created",
    updated: "dept.department.updated",
    statusChanged: "dept.department.status_changed",
  },
  members: {
    created: "dept.member.created",
    updated: "dept.member.updated",
    ended: "dept.member.ended",
  },
  responsibilities: {
    created: "dept.responsibility.created",
    updated: "dept.responsibility.updated",
  },
  objectives: {
    created: "dept.objective.created",
    updated: "dept.objective.updated",
    statusChanged: "dept.objective.status_changed",
  },
  crossDepartmentRequests: {
    created: "dept.cross_department_request.created",
    updated: "dept.cross_department_request.updated",
    statusChanged: "dept.cross_department_request.status_changed",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type DepartmentEventName =
  DeepValueOf<typeof DEPARTMENT_EVENT_NAMES>;
