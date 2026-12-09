import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /player-roles"),
  create: pending("POST /player-roles"),
  get: pending("GET /player-roles/:id"),
  update: pending("PATCH /player-roles/:id"),
};
