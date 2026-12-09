import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /campaigns"),
  create: pending("POST /campaigns"),
  get: pending("GET /campaigns/:id"),
  update: pending("PATCH /campaigns/:id"),
  approve: pending("POST /campaigns/:id/approve"),
};
