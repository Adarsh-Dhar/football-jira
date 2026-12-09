import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /clearances"),
  create: pending("POST /clearances"),
  get: pending("GET /clearances/:id"),
  update: pending("PATCH /clearances/:id"),
  approve: pending("POST /clearances/:id/approve"),
  reject: pending("POST /clearances/:id/reject"),
};
