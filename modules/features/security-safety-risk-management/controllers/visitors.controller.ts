import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /visitors"),
  create: pending("POST /visitors"),
  get: pending("GET /visitors/:id"),
  update: pending("PATCH /visitors/:id"),
};
