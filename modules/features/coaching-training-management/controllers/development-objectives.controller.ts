import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /development-objectives"),
  create: pending("POST /development-objectives"),
  get: pending("GET /development-objectives/:id"),
  update: pending("PATCH /development-objectives/:id"),
};
