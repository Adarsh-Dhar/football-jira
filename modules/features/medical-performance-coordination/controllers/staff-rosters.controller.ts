import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /staff-rosters"),
  create: pending("POST /staff-rosters"),
  get: pending("GET /staff-rosters/:id"),
  update: pending("PATCH /staff-rosters/:id"),
};
