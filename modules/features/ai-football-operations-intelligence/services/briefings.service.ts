import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  BriefingsRepository,
  toBriefings,
} from "../repositories/briefings.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  briefingsNotFound,
  briefingsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createBriefingsEvent, briefingsEventNames } from "../events/index.ts";
import {
  generateGeminiText,
  isGeminiConfigured,
} from "../integrations/gemini.ts";
import { buildClubContext } from "./club-context.ts";
import { HttpError } from "../errors/app-error.ts";
import {
  BRIEFINGS_STATUSES,
  BRIEFINGS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface BriefingsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateBriefingsInput {
  title: string;
  periodOn?: string;
  storageKey?: string;
  content?: string;
  /** Generate briefing content from club context via the AI provider. */
  generate?: boolean;
}

export interface UpdateBriefingsInput {
  title?: string;
  periodOn?: string;
  storageKey?: string;
  content?: string;
  status?: string;
}


export class BriefingsService {
  private readonly repo: BriefingsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new BriefingsRepository(db);
  }

  async list(clubId: string, query: BriefingsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !BRIEFINGS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown briefings status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toBriefings), total, page, limit);
  }

  async get(clubId: string, briefingsId: string) {
    const row = await this.repo.findById(clubId, briefingsId);
    if (!row) {
      throw briefingsNotFound(briefingsId);
    }
    return toBriefings(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateBriefingsInput,
    correlationId?: string,
  ) {
    // Generation runs outside the DB transaction: external HTTP call.
    let content = input.content;
    let status: string | undefined;
    if (input.generate && !content) {
      if (!isGeminiConfigured()) {
        content =
          "The AI provider is not configured on this deployment " +
          "(GEMINI_API_KEY is missing), so this briefing could not be " +
          "generated automatically.";
      } else {
        try {
          const context = await buildClubContext(this.db, clubId);
          content = await generateGeminiText(
            `Write a football operations briefing titled "${input.title}" ` +
              `for the club's management. Cover the most important ` +
              `operational items: upcoming fixtures and workload, ` +
              `finance position, squad availability and any risks ` +
              `visible in the context. Use headings and bullet points.`,
            context,
          );
          status = "ready";
        } catch (error) {
          throw new HttpError(502, "AI provider request failed", {
            code: "ai_provider_error",
            cause: error,
          });
        }
      }
    }

    const record = await withTransaction(this.db, async (tx) => {
      const repo = new BriefingsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        periodOn: input.periodOn,
        storageKey: input.storageKey,
        content,
        status,
      });

      await outbox.append(
        createBriefingsEvent(
          "created",
          toBriefings(row),
          domainEventMeta(clubId, actorId, "briefings", row.id, correlationId),
        ),
      );
      return row;
    });

    return toBriefings(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    briefingsId: string,
    fields: UpdateBriefingsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, briefingsId);
    if (!existing) {
      throw briefingsNotFound(briefingsId);
    }

    if (fields.status !== undefined) {
      if (!BRIEFINGS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown briefings status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          BRIEFINGS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw briefingsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new BriefingsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, briefingsId, {
        title: fields.title,
        periodOn: fields.periodOn,
        storageKey: fields.storageKey,
        content: fields.content,
        status: fields.status,
      });
      if (!row) {
        throw briefingsNotFound(briefingsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "briefings",
        briefingsId,
        correlationId,
      );
      const mapped = toBriefings(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createBriefingsEvent(
            fields.status as keyof typeof briefingsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createBriefingsEvent(
          "updated",
          { briefingsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toBriefings(updated);
  }

}

export async function getBriefingsService(): Promise<BriefingsService> {
  return new BriefingsService(await getDatabaseClient());
}
