import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /itineraries"),
  create: pending("POST /itineraries"),
  get: pending("GET /itineraries/:id"),
  update: pending("PATCH /itineraries/:id"),
};
