import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /press-conferences"),
  create: pending("POST /press-conferences"),
  get: pending("GET /press-conferences/:id"),
  update: pending("PATCH /press-conferences/:id"),
};
