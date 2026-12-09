import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /repairs"),
  create: pending("POST /repairs"),
  get: pending("GET /repairs/:id"),
  update: pending("PATCH /repairs/:id"),
};
