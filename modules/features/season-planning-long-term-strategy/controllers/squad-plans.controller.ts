import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /squad-plans"),
  create: pending("POST /squad-plans"),
  get: pending("GET /squad-plans/:id"),
  update: pending("PATCH /squad-plans/:id"),
  approve: pending("POST /squad-plans/:id/approve"),
};
