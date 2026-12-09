import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /approvals"),
  create: pending("POST /approvals"),
  get: pending("GET /approvals/:id"),
  update: pending("PATCH /approvals/:id"),
  approve: pending("POST /approvals/:id/approve"),
  reject: pending("POST /approvals/:id/reject"),
};
