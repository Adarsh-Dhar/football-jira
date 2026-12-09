import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /media-requests"),
  create: pending("POST /media-requests"),
  get: pending("GET /media-requests/:id"),
  update: pending("PATCH /media-requests/:id"),
  approve: pending("POST /media-requests/:id/approve"),
  reject: pending("POST /media-requests/:id/reject"),
};
