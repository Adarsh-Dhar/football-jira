import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /budgets"),
  create: pending("POST /budgets"),
  get: pending("GET /budgets/:id"),
  update: pending("PATCH /budgets/:id"),
  approve: pending("POST /budgets/:id/approve"),
  reject: pending("POST /budgets/:id/reject"),
};
