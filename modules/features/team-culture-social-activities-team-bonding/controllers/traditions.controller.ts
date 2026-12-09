import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /traditions"),
  create: pending("POST /traditions"),
  get: pending("GET /traditions/:id"),
  update: pending("PATCH /traditions/:id"),
};
