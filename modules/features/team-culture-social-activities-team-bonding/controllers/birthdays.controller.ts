import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /birthdays"),
  create: pending("POST /birthdays"),
  get: pending("GET /birthdays/:id"),
  update: pending("PATCH /birthdays/:id"),
};
