import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /retirement-transition"),
  create: pending("POST /retirement-transition"),
  get: pending("GET /retirement-transition/:id"),
  update: pending("PATCH /retirement-transition/:id"),
};
