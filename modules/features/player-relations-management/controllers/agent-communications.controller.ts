import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /agent-communications"),
  create: pending("POST /agent-communications"),
  get: pending("GET /agent-communications/:id"),
  update: pending("PATCH /agent-communications/:id"),
};
