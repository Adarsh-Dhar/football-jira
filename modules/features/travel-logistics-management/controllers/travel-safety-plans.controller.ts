import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /travel-safety-plans"),
  create: pending("POST /travel-safety-plans"),
  get: pending("GET /travel-safety-plans/:id"),
  update: pending("PATCH /travel-safety-plans/:id"),
  approve: pending("POST /travel-safety-plans/:id/approve"),
  reject: pending("POST /travel-safety-plans/:id/reject"),
};
