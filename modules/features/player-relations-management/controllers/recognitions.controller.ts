import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /recognitions"),
  create: pending("POST /recognitions"),
  get: pending("GET /recognitions/:id"),
  update: pending("PATCH /recognitions/:id"),
};
