import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /organisation-units"),
  create: pending("POST /organisation-units"),
  get: pending("GET /organisation-units/:id"),
  update: pending("PATCH /organisation-units/:id"),
};
