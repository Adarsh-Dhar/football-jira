import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /recovery-activities"),
  create: pending("POST /recovery-activities"),
  get: pending("GET /recovery-activities/:id"),
  update: pending("PATCH /recovery-activities/:id"),
};
