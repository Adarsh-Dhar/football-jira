import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /shifts"),
  create: pending("POST /shifts"),
  get: pending("GET /shifts/:id"),
  update: pending("PATCH /shifts/:id"),
};
