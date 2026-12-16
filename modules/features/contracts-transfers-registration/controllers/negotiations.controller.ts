import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getNegotiationService } from "../services/negotiation.service.ts";
import type { NegotiationEntryInput } from "../services/negotiation.service.ts";

function context(req: Request): { clubId: string; actorId?: string } {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return { clubId: req.clubId, actorId: req.auth?.userId };
}

export const negotiationController = {
  async listForContract(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getNegotiationService();
    const data = await service.listForContract(
      clubId,
      req.params.id as string,
    );
    res.json({ data });
  },

  async addForContract(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getNegotiationService();
    const entry = await service.addForContract(
      clubId,
      actorId,
      req.params.id as string,
      req.body as NegotiationEntryInput,
    );
    res.status(201).json({ data: entry });
  },

  async listForTransfer(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getNegotiationService();
    const data = await service.listForTransfer(
      clubId,
      req.params.id as string,
    );
    res.json({ data });
  },

  async addForTransfer(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getNegotiationService();
    const entry = await service.addForTransfer(
      clubId,
      actorId,
      req.params.id as string,
      req.body as NegotiationEntryInput,
    );
    res.status(201).json({ data: entry });
  },
};
