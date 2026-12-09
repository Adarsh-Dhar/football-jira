import { pending } from "./pending.ts";

export const pathwaysController = {
  listPathways: pending("GET /pathways"),
  createPathway: pending("POST /pathways"),
  getPathway: pending("GET /pathways/:pathwayId"),
  updatePathway: pending(
    "PATCH /pathways/:pathwayId",
  ),
  createStage: pending(
    "POST /pathways/:pathwayId/stages",
  ),
  updateStage: pending(
    "PATCH /pathways/:pathwayId/stages/:stageId",
  ),
  getPlayerProgression: pending(
    "GET /pathways/players/:playerId/progression",
  ),
  requestTransition: pending(
    "POST /pathways/transitions",
  ),
  approveTransition: pending(
    "POST /pathways/transitions/:transitionId/approve",
  ),
  rejectTransition: pending(
    "POST /pathways/transitions/:transitionId/reject",
  ),
  getTransitionHistory: pending(
    "GET /pathways/players/:playerId/transitions",
  ),
};
