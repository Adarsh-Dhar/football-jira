import { Router } from "express";

import {
  AcademyPermission,
} from "../policies/permissions.ts";

import {
  auditAccess,
  auditMutation,
  authenticate,
  idempotency,
  requireClubContext,
  requirePermission,
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/index.ts";

import {
  checkEligibilityQuerySchema,
  createRegistrationSchema,
  listRegistrationsQuerySchema,
  rejectRegistrationSchema,
  registrationIdParamsSchema,
  updateRegistrationSchema,
} from "../schemas/registrations.schemas.ts";

import { registrationsController } from "../controllers/registrations.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.get(
  "/eligibility",
  requirePermission(AcademyPermission.RegistrationsRead),
  validateQuery(checkEligibilityQuerySchema),
  auditAccess({
    action: "registrations.eligibility.check",
    resourceType: "registration",
  }),
  registrationsController.checkEligibility,
);

router.get(
  "/",
  requirePermission(AcademyPermission.RegistrationsRead),
  validateQuery(listRegistrationsQuerySchema),
  auditAccess({
    action: "registrations.list",
    resourceType: "registration",
  }),
  registrationsController.listRegistrations,
);

router.post(
  "/",
  requirePermission(AcademyPermission.RegistrationsManage),
  idempotency(),
  validateBody(createRegistrationSchema),
  auditMutation({
    action: "registrations.create",
    resourceType: "registration",
  }),
  registrationsController.createRegistration,
);

router.get(
  "/:registrationId",
  requirePermission(AcademyPermission.RegistrationsRead),
  validateParams(registrationIdParamsSchema),
  auditAccess({
    action: "registrations.read",
    resourceType: "registration",
    resourceIdParam: "registrationId",
  }),
  registrationsController.getRegistration,
);

router.patch(
  "/:registrationId",
  requirePermission(AcademyPermission.RegistrationsManage),
  validateParams(registrationIdParamsSchema),
  validateBody(updateRegistrationSchema),
  auditMutation({
    action: "registrations.update",
    resourceType: "registration",
    resourceIdParam: "registrationId",
  }),
  registrationsController.updateRegistration,
);

router.post(
  "/:registrationId/submit",
  requirePermission(AcademyPermission.RegistrationsManage),
  idempotency(),
  validateParams(registrationIdParamsSchema),
  auditMutation({
    action: "registrations.submit",
    resourceType: "registration",
    resourceIdParam: "registrationId",
  }),
  registrationsController.submitRegistration,
);

router.post(
  "/:registrationId/approve",
  requirePermission(AcademyPermission.RegistrationsApprove),
  validateParams(registrationIdParamsSchema),
  auditMutation({
    action: "registrations.approve",
    resourceType: "registration",
    resourceIdParam: "registrationId",
  }),
  registrationsController.approveRegistration,
);

router.post(
  "/:registrationId/reject",
  requirePermission(AcademyPermission.RegistrationsApprove),
  validateParams(registrationIdParamsSchema),
  validateBody(rejectRegistrationSchema),
  auditMutation({
    action: "registrations.reject",
    resourceType: "registration",
    resourceIdParam: "registrationId",
  }),
  registrationsController.rejectRegistration,
);

router.post(
  "/:registrationId/renew",
  requirePermission(AcademyPermission.RegistrationsManage),
  idempotency(),
  validateParams(registrationIdParamsSchema),
  auditMutation({
    action: "registrations.renew",
    resourceType: "registration",
    resourceIdParam: "registrationId",
  }),
  registrationsController.renewRegistration,
);

router.get(
  "/:registrationId/expiry",
  requirePermission(AcademyPermission.RegistrationsRead),
  validateParams(registrationIdParamsSchema),
  auditAccess({
    action: "registrations.expiry.read",
    resourceType: "registration",
    resourceIdParam: "registrationId",
  }),
  registrationsController.getExpiry,
);

router.post(
  "/:registrationId/reconcile",
  requirePermission(AcademyPermission.RegistrationsApprove),
  validateParams(registrationIdParamsSchema),
  auditMutation({
    action: "registrations.reconcile",
    resourceType: "registration",
    resourceIdParam: "registrationId",
  }),
  registrationsController.reconcileExternal,
);

export default router;
