import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /risks"),
  create: pending("POST /risks"),
  get: pending("GET /risks/:id"),
  update: pending("PATCH /risks/:id"),
};
