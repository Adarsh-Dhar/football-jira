import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /video-sessions"),
  create: pending("POST /video-sessions"),
  get: pending("GET /video-sessions/:id"),
  update: pending("PATCH /video-sessions/:id"),
};
