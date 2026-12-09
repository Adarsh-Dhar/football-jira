import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /supplies"),
  create: pending("POST /supplies"),
  get: pending("GET /supplies/:id"),
  update: pending("PATCH /supplies/:id"),
};
