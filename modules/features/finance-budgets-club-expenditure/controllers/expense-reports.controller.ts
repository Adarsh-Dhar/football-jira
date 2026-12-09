import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /expense-reports"),
  create: pending("POST /expense-reports"),
  get: pending("GET /expense-reports/:id"),
  update: pending("PATCH /expense-reports/:id"),
  approve: pending("POST /expense-reports/:id/approve"),
  reject: pending("POST /expense-reports/:id/reject"),
};
