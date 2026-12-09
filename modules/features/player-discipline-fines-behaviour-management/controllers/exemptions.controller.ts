import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /exemptions"),
  create: pending("POST /exemptions"),
  get: pending("GET /exemptions/:id"),
  update: pending("PATCH /exemptions/:id"),
  approve: pending("POST /exemptions/:id/approve"),
  reject: pending("POST /exemptions/:id/reject"),
};
