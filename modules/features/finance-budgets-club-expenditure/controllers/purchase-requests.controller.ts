import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /purchase-requests"),
  create: pending("POST /purchase-requests"),
  get: pending("GET /purchase-requests/:id"),
  update: pending("PATCH /purchase-requests/:id"),
  approve: pending("POST /purchase-requests/:id/approve"),
  reject: pending("POST /purchase-requests/:id/reject"),
};
