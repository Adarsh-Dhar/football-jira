import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /clearance-requests"),
  create: pending("POST /clearance-requests"),
  get: pending("GET /clearance-requests/:id"),
  update: pending("PATCH /clearance-requests/:id"),
  approve: pending("POST /clearance-requests/:id/approve"),
  reject: pending("POST /clearance-requests/:id/reject"),
};
