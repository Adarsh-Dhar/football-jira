import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /initiatives"),
  create: pending("POST /initiatives"),
  get: pending("GET /initiatives/:id"),
  update: pending("PATCH /initiatives/:id"),
};
