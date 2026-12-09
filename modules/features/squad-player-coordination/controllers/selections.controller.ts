import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /selections"),
  create: pending("POST /selections"),
  get: pending("GET /selections/:id"),
  update: pending("PATCH /selections/:id"),
  approve: pending("POST /selections/:id/approve"),
  reject: pending("POST /selections/:id/reject"),
};
