import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /gifts-hospitality"),
  create: pending("POST /gifts-hospitality"),
  get: pending("GET /gifts-hospitality/:id"),
  update: pending("PATCH /gifts-hospitality/:id"),
  approve: pending("POST /gifts-hospitality/:id/approve"),
  reject: pending("POST /gifts-hospitality/:id/reject"),
};
