import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /procedures"),
  create: pending("POST /procedures"),
  get: pending("GET /procedures/:id"),
  update: pending("PATCH /procedures/:id"),
  approve: pending("POST /procedures/:id/approve"),
  reject: pending("POST /procedures/:id/reject"),
};
