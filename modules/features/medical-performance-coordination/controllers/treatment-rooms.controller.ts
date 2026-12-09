import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /treatment-rooms"),
  create: pending("POST /treatment-rooms"),
  get: pending("GET /treatment-rooms/:id"),
  update: pending("PATCH /treatment-rooms/:id"),
};
