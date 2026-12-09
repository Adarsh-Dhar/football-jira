import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /meetings"),
  create: pending("POST /meetings"),
  get: pending("GET /meetings/:id"),
  update: pending("PATCH /meetings/:id"),
};
