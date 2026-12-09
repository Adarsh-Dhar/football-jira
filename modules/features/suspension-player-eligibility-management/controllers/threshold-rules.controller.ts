import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /threshold-rules"),
  create: pending("POST /threshold-rules"),
  get: pending("GET /threshold-rules/:id"),
  update: pending("PATCH /threshold-rules/:id"),
  approve: pending("POST /threshold-rules/:id/approve"),
  reject: pending("POST /threshold-rules/:id/reject"),
};
