import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /rehab-sessions"),
  create: pending("POST /rehab-sessions"),
  get: pending("GET /rehab-sessions/:id"),
  update: pending("PATCH /rehab-sessions/:id"),
};
