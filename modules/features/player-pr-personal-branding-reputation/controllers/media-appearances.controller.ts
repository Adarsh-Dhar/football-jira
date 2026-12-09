import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /media-appearances"),
  create: pending("POST /media-appearances"),
  get: pending("GET /media-appearances/:id"),
  update: pending("PATCH /media-appearances/:id"),
};
