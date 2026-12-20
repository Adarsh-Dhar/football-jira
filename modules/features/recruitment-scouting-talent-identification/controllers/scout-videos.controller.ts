import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getScoutVideosService } from "../services/index.ts";
import type {
  ClipsListQuery,
  CreateClipInput,
  CreateScoutVideoInput,
  ScoutVideosListQuery,
  UpdateClipInput,
  UpdateScoutVideoInput,
} from "../services/index.ts";
import type { ScoutingCaller } from "../services/scouting-assignments.service.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
  caller: ScoutingCaller;
} {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return {
    clubId: req.clubId,
    actorId: req.auth?.userId,
    caller: {
      userId: req.auth?.userId,
      permissions: req.auth?.permissions,
    },
  };
}

export const controller = {
  async list(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getScoutVideosService();
    const result = await service.list(
      clubId,
      req.query as unknown as ScoutVideosListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId, caller } = context(req);
    const service = await getScoutVideosService();
    const record = await service.create(
      clubId,
      actorId,
      req.body as CreateScoutVideoInput,
      req.requestId,
      caller,
    );
    res.status(201).json({ data: record });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getScoutVideosService();
    const record = await service.get(clubId, req.params.id as string);
    res.json({ data: record });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId, caller } = context(req);
    const service = await getScoutVideosService();
    const record = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateScoutVideoInput,
      req.requestId,
      caller,
    );
    res.json({ data: record });
  },

  async remove(req: Request, res: Response) {
    const { clubId, actorId, caller } = context(req);
    const service = await getScoutVideosService();
    const result = await service.remove(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
      caller,
    );
    res.json(result);
  },

  // ---------------------------------------------------------- clips --

  async listClips(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getScoutVideosService();
    const result = await service.listClips(
      clubId,
      req.query as unknown as ClipsListQuery,
    );
    res.json(result);
  },

  async createClip(req: Request, res: Response) {
    const { clubId, actorId, caller } = context(req);
    const service = await getScoutVideosService();
    const record = await service.createClip(
      clubId,
      actorId,
      req.body as CreateClipInput,
      req.requestId,
      caller,
    );
    res.status(201).json({ data: record });
  },

  async updateClip(req: Request, res: Response) {
    const { clubId, actorId, caller } = context(req);
    const service = await getScoutVideosService();
    const record = await service.updateClip(
      clubId,
      actorId,
      req.params.clipId as string,
      req.body as UpdateClipInput,
      req.requestId,
      caller,
    );
    res.json({ data: record });
  },

  async removeClip(req: Request, res: Response) {
    const { clubId, actorId, caller } = context(req);
    const service = await getScoutVideosService();
    const result = await service.removeClip(
      clubId,
      actorId,
      req.params.clipId as string,
      req.requestId,
      caller,
    );
    res.json(result);
  },
};
