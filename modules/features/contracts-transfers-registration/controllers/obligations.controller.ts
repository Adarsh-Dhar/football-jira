import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /obligations"),
  create: pending("POST /obligations"),
  get: pending("GET /obligations/:id"),
  update: pending("PATCH /obligations/:id"),
};
