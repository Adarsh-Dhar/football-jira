import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /appointments"),
  create: pending("POST /appointments"),
  get: pending("GET /appointments/:id"),
  update: pending("PATCH /appointments/:id"),
};
