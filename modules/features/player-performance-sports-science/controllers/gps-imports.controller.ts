import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getGpsImportService } from "../services/index.ts";
import type {
  CommitImportInput,
  CreateGpsImportInput,
  GpsImportListQuery,
  MetricListQuery,
  UpdateGpsImportInput,
  ValidateImportInput,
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
    const service = await getGpsImportService();
    const result = await service.list(
      clubId,
      req.query as unknown as GpsImportListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getGpsImportService();
    const entity = await service.create(
      clubId,
      actorId,
      req.body as CreateGpsImportInput,
      req.requestId,
    );
    res.status(201).json({ data: entity });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getGpsImportService();
    const entity = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: entity });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getGpsImportService();
    const entity = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateGpsImportInput,
    );
    res.json({ data: entity });
  },

  async validate(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getGpsImportService();
    const report = await service.validateImport(
      clubId,
      req.body as ValidateImportInput,
    );
    res.json({ data: report });
  },

  async commit(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getGpsImportService();
    const result = await service.commitImport(
      clubId,
      actorId,
      req.body as CommitImportInput,
      req.requestId,
    );
    res.status(201).json(result);
  },

  async metrics(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getGpsImportService();
    const result = await service.listMetrics(
      clubId,
      req.query as unknown as MetricListQuery,
    );
    res.json(result);
  },

  async aggregateMetric(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getGpsImportService();
    const result = await service.aggregateMetric(clubId, {
      playerId: req.query.playerId as string | undefined,
      metricKey: req.query.metricKey as string,
      from: req.query.from as string | undefined,
      to: req.query.to as string | undefined,
    });
    res.json({ data: result });
  },

  async mappings(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getGpsImportService();
    const result = await service.listAthleteMappings(clubId);
    res.json(result);
  },

  async upsertMapping(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getGpsImportService();
    const mapping = await service.upsertAthleteMapping(
      clubId,
      req.body as {
        externalAthleteId: string;
        playerId: string;
        source?: string;
      },
    );
    res.status(201).json({ data: mapping });
  },
};
