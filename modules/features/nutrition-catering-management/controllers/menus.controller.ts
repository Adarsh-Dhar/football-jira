import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /menus"),
  create: pending("POST /menus"),
  get: pending("GET /menus/:id"),
  update: pending("PATCH /menus/:id"),
  approve: pending("POST /menus/:id/approve"),
  reject: pending("POST /menus/:id/reject"),
};
