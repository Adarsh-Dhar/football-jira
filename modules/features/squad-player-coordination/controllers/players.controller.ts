import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /players"),
  create: pending("POST /players"),
  get: pending("GET /players/:id"),
  update: pending("PATCH /players/:id"),
};
