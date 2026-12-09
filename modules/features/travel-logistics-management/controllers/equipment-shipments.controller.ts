import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /equipment-shipments"),
  create: pending("POST /equipment-shipments"),
  get: pending("GET /equipment-shipments/:id"),
  update: pending("PATCH /equipment-shipments/:id"),
};
