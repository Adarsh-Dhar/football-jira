import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /competition-rules"),
  create: pending("POST /competition-rules"),
  get: pending("GET /competition-rules/:id"),
  update: pending("PATCH /competition-rules/:id"),
  approve: pending("POST /competition-rules/:id/approve"),
  reject: pending("POST /competition-rules/:id/reject"),
};
