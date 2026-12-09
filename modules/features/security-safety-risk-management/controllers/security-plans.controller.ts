import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /security-plans"),
  create: pending("POST /security-plans"),
  get: pending("GET /security-plans/:id"),
  update: pending("PATCH /security-plans/:id"),
  approve: pending("POST /security-plans/:id/approve"),
};
