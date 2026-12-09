import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /memberships"),
  create: pending("POST /memberships"),
  get: pending("GET /memberships/:id"),
  update: pending("PATCH /memberships/:id"),
};
