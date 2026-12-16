import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getConsentService } from "../services/index.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
} {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return { clubId: req.clubId, actorId: req.auth?.userId };
}

export const guardianConsentsController = {
  async createConsentRequest(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getConsentService();
    const consent = await service.createRequest(
      clubId,
      actorId,
      req.body,
    );
    res.status(201).json({ data: consent });
  },

  async listConsents(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getConsentService();
    const result = await service.list(clubId, req.query);
    res.json(result);
  },

  async listPlayerConsents(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getConsentService();
    const result = await service.listForPlayer(
      clubId,
      req.params.playerId as string,
      req.query,
    );
    res.json(result);
  },

  async getConsent(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getConsentService();
    const consent = await service.get(
      clubId,
      req.params.consentId as string,
    );
    res.json({ data: consent });
  },

  async updateConsent(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getConsentService();
    const consent = await service.update(
      clubId,
      actorId,
      req.params.consentId as string,
      req.body,
    );
    res.json({ data: consent });
  },

  async recordConsentApproval(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const body = req.body as { decision?: string; notes?: string };
    const service = await getConsentService();
    const consent = await service.approve(
      clubId,
      actorId,
      req.params.consentId as string,
      body.notes,
    );
    res.json({ data: consent });
  },

  async recordConsentWithdrawal(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const body = req.body as { decision?: string; notes?: string };
    const service = await getConsentService();
    const consent = await service.withdraw(
      clubId,
      actorId,
      req.params.consentId as string,
      body.notes,
    );
    res.json({ data: consent });
  },

  async getConsentHistory(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getConsentService();
    const history = await service.getHistory(
      clubId,
      req.params.consentId as string,
    );
    res.json({ data: history });
  },

  async checkConsentValidity(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getConsentService();
    const result = await service.checkValidity(clubId, {
      ...(req.query as {
        playerId?: string;
        consentType: string;
        purpose?: string;
        version?: string;
      }),
    });
    res.json({ data: result });
  },
};
