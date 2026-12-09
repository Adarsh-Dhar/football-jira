import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getRegistrationService,
} from "../services/index.ts";
import type { RegistrationListQuery } from "../services/index.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
} {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return { clubId: req.clubId, actorId: req.auth?.userId };
}

export const registrationsController = {
  async listRegistrations(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getRegistrationService();
    const result = await service.list(
      clubId,
      req.query as unknown as RegistrationListQuery,
    );
    res.json(result);
  },

  async createRegistration(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getRegistrationService();
    const registration = await service.create(
      clubId,
      actorId,
      req.body,
      req.requestId,
    );
    res.status(201).json({ data: registration });
  },

  async getRegistration(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getRegistrationService();
    const registration = await service.get(
      clubId,
      req.params.registrationId as string,
    );
    res.json({ data: registration });
  },

  async updateRegistration(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getRegistrationService();
    const registration = await service.update(
      clubId,
      actorId,
      req.params.registrationId as string,
      req.body,
    );
    res.json({ data: registration });
  },

  async submitRegistration(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getRegistrationService();
    const registration = await service.submit(
      clubId,
      actorId,
      req.params.registrationId as string,
      req.requestId,
    );
    res.json({ data: registration });
  },

  async approveRegistration(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getRegistrationService();
    const registration = await service.approve(
      clubId,
      actorId,
      req.params.registrationId as string,
      req.requestId,
    );
    res.json({ data: registration });
  },

  async rejectRegistration(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const body = req.body as { reason: string };
    const service = await getRegistrationService();
    const registration = await service.reject(
      clubId,
      actorId,
      req.params.registrationId as string,
      body.reason,
      req.requestId,
    );
    res.json({ data: registration });
  },

  async renewRegistration(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getRegistrationService();
    const registration = await service.renew(
      clubId,
      actorId,
      req.params.registrationId as string,
      req.requestId,
    );
    res.status(201).json({ data: registration });
  },

  async getExpiry(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getRegistrationService();
    const expiry = await service.getExpiry(
      clubId,
      req.params.registrationId as string,
    );
    res.json({ data: expiry });
  },

  async checkEligibility(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getRegistrationService();
    const result = await service.checkEligibility(clubId, {
      competitionId: req.query.competitionId as string,
      asOf: req.query.asOf as string | undefined,
    });
    res.json({ data: result });
  },

  async reconcileExternal(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getRegistrationService();
    const result = await service.reconcile(
      clubId,
      actorId,
      req.params.registrationId as string,
      req.requestId,
    );
    res.json({ data: result });
  },
};
