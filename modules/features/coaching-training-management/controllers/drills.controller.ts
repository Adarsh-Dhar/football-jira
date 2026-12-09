import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /drills"),
  create: pending("POST /drills"),
  get: pending("GET /drills/:id"),
  update: pending("PATCH /drills/:id"),
};
