import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getMemberService } from "../services/index.ts";
import type {
  CreateMemberInput,
  MemberListQuery,
  UpdateMemberInput,
} from "../services/index.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
} {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return { clubId: req.clubId, actorId: req.auth?.userId };
}

export const controller = {
  async list(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getMemberService();
    const result = await service.list(
      clubId,
      req.query as unknown as MemberListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMemberService();
    const member = await service.create(
      clubId,
      actorId,
      req.body as CreateMemberInput,
      req.requestId,
    );
    res.status(201).json({ data: member });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getMemberService();
    const member = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: member });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMemberService();
    const member = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateMemberInput,
      req.requestId,
    );
    res.json({ data: member });
  },
};
