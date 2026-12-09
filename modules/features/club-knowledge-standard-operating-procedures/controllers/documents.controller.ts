import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /documents"),
  create: pending("POST /documents"),
  get: pending("GET /documents/:id"),
  update: pending("PATCH /documents/:id"),
  approve: pending("POST /documents/:id/approve"),
  reject: pending("POST /documents/:id/reject"),
};
