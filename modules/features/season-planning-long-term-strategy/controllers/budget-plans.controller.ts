import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /budget-plans"),
  create: pending("POST /budget-plans"),
  get: pending("GET /budget-plans/:id"),
  update: pending("PATCH /budget-plans/:id"),
  approve: pending("POST /budget-plans/:id/approve"),
};
