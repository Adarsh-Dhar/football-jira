import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /affected-modules"),
  create: pending("POST /affected-modules"),
  get: pending("GET /affected-modules/:id"),
  update: pending("PATCH /affected-modules/:id"),
};
