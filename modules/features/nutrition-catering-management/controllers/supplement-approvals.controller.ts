import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /supplement-approvals"),
  create: pending("POST /supplement-approvals"),
  get: pending("GET /supplement-approvals/:id"),
  update: pending("PATCH /supplement-approvals/:id"),
  approve: pending("POST /supplement-approvals/:id/approve"),
  reject: pending("POST /supplement-approvals/:id/reject"),
};
