import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /attendance"),
  create: pending("POST /attendance"),
  get: pending("GET /attendance/:id"),
  update: pending("PATCH /attendance/:id"),
};
