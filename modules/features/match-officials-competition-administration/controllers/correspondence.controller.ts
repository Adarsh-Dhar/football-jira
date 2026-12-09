import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /correspondence"),
  create: pending("POST /correspondence"),
  get: pending("GET /correspondence/:id"),
  update: pending("PATCH /correspondence/:id"),
};
