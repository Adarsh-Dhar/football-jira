import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /partners"),
  create: pending("POST /partners"),
  get: pending("GET /partners/:id"),
  update: pending("PATCH /partners/:id"),
};
