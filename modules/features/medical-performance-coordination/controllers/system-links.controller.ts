import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /system-links"),
  create: pending("POST /system-links"),
  get: pending("GET /system-links/:id"),
  update: pending("PATCH /system-links/:id"),
};
