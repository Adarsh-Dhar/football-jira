import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requireAnyPermission, requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import {
  createVideoSchema, idParamsSchema, listVideosQuerySchema, updateVideoSchema,
} from "../schemas/scout-videos.schemas.ts";
import {
  clipParamsSchema, createClipSchema, listClipsQuerySchema, updateClipSchema,
} from "../schemas/scout-observations.schemas.ts";
import { controller } from "../controllers/scout-videos.controller.ts";
import { controller as observationsController } from "../controllers/scout-observations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ScoutVideosRead), validateQuery(listVideosQuerySchema), auditAccess({ action: "scout-videos.list", resourceType: "scout-videos" }), controller.list);
// Only administrators and head scouts manage the library; the
// service enforces the same rule server-side.
router.post("/", requirePermission(Permission.ScoutVideosManage), idempotency(), validateBody(createVideoSchema), auditMutation({ action: "scout-videos.create", resourceType: "scout-videos" }), controller.create);
router.get("/clips", requirePermission(Permission.ScoutVideosRead), validateQuery(listClipsQuerySchema), auditAccess({ action: "scout-video-clips.list", resourceType: "scout-video-clips" }), controller.listClips);
router.post("/clips", requirePermission(Permission.ScoutVideosManage), idempotency(), validateBody(createClipSchema), auditMutation({ action: "scout-video-clips.create", resourceType: "scout-video-clips" }), controller.createClip);
router.patch("/clips/:clipId", requirePermission(Permission.ScoutVideosManage), validateParams(clipParamsSchema), validateBody(updateClipSchema), auditMutation({ action: "scout-video-clips.update", resourceType: "scout-video-clips" }), controller.updateClip);
router.delete("/clips/:clipId", requirePermission(Permission.ScoutVideosManage), validateParams(clipParamsSchema), auditMutation({ action: "scout-video-clips.delete", resourceType: "scout-video-clips" }), controller.removeClip);
router.get("/:id/observations", requirePermission(Permission.ScoutObservationsRead), validateParams(idParamsSchema), auditAccess({ action: "scout-observations.for-video", resourceType: "scout-observations" }), observationsController.listForVideo);
router.get("/:id", requirePermission(Permission.ScoutVideosRead), validateParams(idParamsSchema), auditAccess({ action: "scout-videos.get", resourceType: "scout-videos" }), controller.get);
router.patch("/:id", requirePermission(Permission.ScoutVideosManage), validateParams(idParamsSchema), validateBody(updateVideoSchema), auditMutation({ action: "scout-videos.update", resourceType: "scout-videos" }), controller.update);
router.delete("/:id", requirePermission(Permission.ScoutVideosManage), validateParams(idParamsSchema), auditMutation({ action: "scout-videos.delete", resourceType: "scout-videos" }), controller.remove);

export default router;
