import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /targets"),
  create: pending("POST /targets"),
  get: pending("GET /targets/:id"),
  update: pending("PATCH /targets/:id"),
};
