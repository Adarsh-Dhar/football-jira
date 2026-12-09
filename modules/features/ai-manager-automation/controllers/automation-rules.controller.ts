import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /automation-rules"),
  create: pending("POST /automation-rules"),
  get: pending("GET /automation-rules/:id"),
  update: pending("PATCH /automation-rules/:id"),
  approve: pending("POST /automation-rules/:id/approve"),
};
