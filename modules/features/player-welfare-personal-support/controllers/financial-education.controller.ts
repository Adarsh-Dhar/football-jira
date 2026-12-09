import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /financial-education"),
  create: pending("POST /financial-education"),
  get: pending("GET /financial-education/:id"),
  update: pending("PATCH /financial-education/:id"),
};
