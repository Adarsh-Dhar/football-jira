import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /gps-imports"),
  create: pending("POST /gps-imports"),
  get: pending("GET /gps-imports/:id"),
  update: pending("PATCH /gps-imports/:id"),
};
