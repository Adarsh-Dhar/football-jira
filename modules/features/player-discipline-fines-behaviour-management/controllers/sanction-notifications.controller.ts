import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /sanction-notifications"),
  create: pending("POST /sanction-notifications"),
  get: pending("GET /sanction-notifications/:id"),
  update: pending("PATCH /sanction-notifications/:id"),
};
