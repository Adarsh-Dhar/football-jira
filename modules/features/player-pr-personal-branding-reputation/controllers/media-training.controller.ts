import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /media-training"),
  create: pending("POST /media-training"),
  get: pending("GET /media-training/:id"),
  update: pending("PATCH /media-training/:id"),
};
