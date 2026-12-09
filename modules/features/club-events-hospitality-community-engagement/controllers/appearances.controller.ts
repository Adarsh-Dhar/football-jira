import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /appearances"),
  create: pending("POST /appearances"),
  get: pending("GET /appearances/:id"),
  update: pending("PATCH /appearances/:id"),
  approve: pending("POST /appearances/:id/approve"),
  reject: pending("POST /appearances/:id/reject"),
};
