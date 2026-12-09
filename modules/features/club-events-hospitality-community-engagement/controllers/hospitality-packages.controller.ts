import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /hospitality-packages"),
  create: pending("POST /hospitality-packages"),
  get: pending("GET /hospitality-packages/:id"),
  update: pending("PATCH /hospitality-packages/:id"),
};
