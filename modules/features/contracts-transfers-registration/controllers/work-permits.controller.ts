import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /work-permits"),
  create: pending("POST /work-permits"),
  get: pending("GET /work-permits/:id"),
  update: pending("PATCH /work-permits/:id"),
};
