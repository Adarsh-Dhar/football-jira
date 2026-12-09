import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /squads"),
  create: pending("POST /squads"),
  get: pending("GET /squads/:id"),
  update: pending("PATCH /squads/:id"),
};
