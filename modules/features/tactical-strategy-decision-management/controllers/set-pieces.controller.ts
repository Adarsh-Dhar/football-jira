import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /set-pieces"),
  create: pending("POST /set-pieces"),
  get: pending("GET /set-pieces/:id"),
  update: pending("PATCH /set-pieces/:id"),
};
