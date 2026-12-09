import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /acknowledgements"),
  create: pending("POST /acknowledgements"),
  get: pending("GET /acknowledgements/:id"),
  update: pending("PATCH /acknowledgements/:id"),
  acknowledge: pending("POST /acknowledgements/:id/acknowledge"),
};
