import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /laundry-batches"),
  create: pending("POST /laundry-batches"),
  get: pending("GET /laundry-batches/:id"),
  update: pending("PATCH /laundry-batches/:id"),
};
