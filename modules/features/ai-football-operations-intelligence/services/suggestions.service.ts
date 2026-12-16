import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  generateGeminiText,
  isGeminiConfigured,
} from "../integrations/gemini.ts";
import { buildClubContext } from "./club-context.ts";
import {
  buildClubEvidence,
  verifySupportingRefs,
} from "./evidence.ts";
import { HttpError } from "../errors/app-error.ts";
import {
  SuggestionsRepository,
  toSuggestions,
} from "../repositories/suggestions.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  suggestionsNotFound,
  suggestionsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSuggestionsEvent, suggestionsEventNames } from "../events/index.ts";
import {
  SUGGESTIONS_STATUSES,
  SUGGESTIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SuggestionsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateSuggestionsInput {
  title: string;
  agentId?: string;
  rationale?: string;
  decidedById?: string;
  decidedAt?: string;
}

export interface UpdateSuggestionsInput {
  title?: string;
  agentId?: string;
  rationale?: string;
  decidedById?: string;
  decidedAt?: string;
  status?: string;
}

export interface GenerateSuggestionsInput {
  count?: number;
  focus?: string;
}

/** One AI-generated recommendation parsed from the provider output. */
export interface GeneratedRecommendation {
  title: string;
  category?: string;
  explanation?: string;
  rationale?: string;
  supportingRefs?: { type: string; id: string; label?: string }[];
}

function str(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== ""
    ? value.trim()
    : undefined;
}

/**
 * Extract and validate the JSON array the model is asked to return.
 * Tolerates markdown fences and surrounding prose; drops malformed
 * entries rather than failing the whole batch.
 */
export function parseGeneratedRecommendations(
  text: string,
  max: number,
): GeneratedRecommendation[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    const start = text.indexOf("[");
    const end = text.lastIndexOf("]");
    if (start === -1 || end <= start) return [];
    try {
      parsed = JSON.parse(text.slice(start, end + 1));
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];

  const out: GeneratedRecommendation[] = [];
  for (const item of parsed) {
    if (out.length >= max) break;
    if (item === null || typeof item !== "object" || Array.isArray(item)) {
      continue;
    }
    const record = item as Record<string, unknown>;
    const title = str(record.title);
    if (!title) continue;

    const refs: GeneratedRecommendation["supportingRefs"] = [];
    if (Array.isArray(record.supportingRefs)) {
      for (const ref of record.supportingRefs) {
        if (ref === null || typeof ref !== "object") continue;
        const r = ref as Record<string, unknown>;
        const type = str(r.type);
        const id = str(r.id);
        if (!type || !id) continue;
        refs.push({ type, id, label: str(r.label) });
      }
    }

    out.push({
      title: title.slice(0, 200),
      category: str(record.category),
      explanation: str(record.explanation),
      rationale: str(record.rationale),
      supportingRefs: refs.length ? refs : undefined,
    });
  }
  return out;
}


export class SuggestionsService {
  private readonly repo: SuggestionsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new SuggestionsRepository(db);
  }

  async list(clubId: string, query: SuggestionsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SUGGESTIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown suggestions status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSuggestions), total, page, limit);
  }

  async get(clubId: string, suggestionsId: string) {
    const row = await this.repo.findById(clubId, suggestionsId);
    if (!row) {
      throw suggestionsNotFound(suggestionsId);
    }
    return toSuggestions(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSuggestionsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new SuggestionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        agentId: input.agentId,
        rationale: input.rationale,
        decidedById: input.decidedById,
        decidedAt: input.decidedAt,
      });

      await outbox.append(
        createSuggestionsEvent(
          "created",
          toSuggestions(row),
          domainEventMeta(clubId, actorId, "suggestions", row.id, correlationId),
        ),
      );
      return row;
    });

    return toSuggestions(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    suggestionsId: string,
    fields: UpdateSuggestionsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, suggestionsId);
    if (!existing) {
      throw suggestionsNotFound(suggestionsId);
    }

    if (fields.status !== undefined) {
      if (!SUGGESTIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown suggestions status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SUGGESTIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw suggestionsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SuggestionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, suggestionsId, {
        title: fields.title,
        agentId: fields.agentId,
        rationale: fields.rationale,
        decidedById: fields.decidedById,
        decidedAt: fields.decidedAt,
        status: fields.status,
      });
      if (!row) {
        throw suggestionsNotFound(suggestionsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "suggestions",
        suggestionsId,
        correlationId,
      );
      const mapped = toSuggestions(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createSuggestionsEvent(
            fields.status as keyof typeof suggestionsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createSuggestionsEvent(
          "updated",
          { suggestionsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toSuggestions(updated);
  }
  /**
   * Generate AI recommendations from live club context. The model
   * call runs outside the DB transaction; each recommendation is
   * stored as a 'proposed' suggestion carrying its explanation and
   * supporting record references for human review.
   */
  async generate(
    clubId: string,
    actorId: string | undefined,
    input: GenerateSuggestionsInput,
    correlationId?: string,
  ) {
    const count = Math.min(Math.max(input.count ?? 3, 1), 5);

    if (!isGeminiConfigured()) {
      throw new HttpError(503, "AI provider is not configured", {
        code: "ai_provider_not_configured",
      });
    }

    const context = await buildClubContext(this.db, clubId);
    // Verified evidence set: the model may only cite records that
    // were actually retrieved for this club.
    const evidence = await buildClubEvidence(this.db, clubId);
    const focus = input.focus?.trim();
    const prompt =
      `Generate up to ${count} operational recommendations for the ` +
      `club's management based on the club context below. ` +
      (focus ? `Focus area: ${focus}. ` : "") +
      `Each recommendation must be concrete and actionable. ` +
      `Respond with ONLY a JSON array - no markdown, no commentary - ` +
      `where each element is ` +
      `{"title": string, "category": string, "explanation": string, ` +
      `"rationale": string, "supportingRefs": ` +
      `[{"type": string, "id": string, "label": string}]}. ` +
      `supportingRefs must use the exact "type:id" references listed ` +
      `in the EVIDENCE section; use an empty array when none apply. ` +
      `Never invent medical, welfare or personal details.` +
      (evidence.promptBlock
        ? `\n\nEVIDENCE (the only citable records):\n${evidence.promptBlock}`
        : "");

    let text: string;
    try {
      text = await generateGeminiText(prompt, context);
    } catch (error) {
      throw new HttpError(502, "AI provider request failed", {
        code: "ai_provider_error",
        cause: error,
      });
    }

    const recommendations = parseGeneratedRecommendations(text, count);
    if (recommendations.length === 0) {
      throw invalidInput(
        "AI provider returned no usable recommendations",
      );
    }

    const records = await withTransaction(this.db, async (tx) => {
      const repo = new SuggestionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const created = [];
      for (const rec of recommendations) {
        // Independently verify every cited reference against the
        // retrieved evidence set; hallucinated ids are dropped.
        const verifiedRefs = verifySupportingRefs(
          rec.supportingRefs,
          evidence,
        );
        const row = await repo.create({
          clubId,
          title: rec.title,
          rationale: rec.rationale,
          explanation: rec.explanation,
          category: rec.category,
          supportingRefs: verifiedRefs.length ? verifiedRefs : undefined,
        });
        await outbox.append(
          createSuggestionsEvent(
            "created",
            toSuggestions(row),
            domainEventMeta(
              clubId,
              actorId,
              "suggestions",
              row.id,
              correlationId,
            ),
          ),
        );
        created.push(row);
      }
      return created;
    });

    return records.map(toSuggestions);
  }

  /**
   * Return a suggestion with its verified supporting evidence.
   * Stored refs are re-checked against the live evidence set so
   * stale or unverifiable references are never surfaced.
   */
  async evidence(clubId: string, suggestionsId: string) {
    const row = await this.repo.findById(clubId, suggestionsId);
    if (!row) {
      throw suggestionsNotFound(suggestionsId);
    }
    const suggestion = toSuggestions(row);
    const stored = Array.isArray(suggestion.supportingRefs)
      ? (suggestion.supportingRefs as {
          type: string;
          id: string;
          label?: string;
        }[])
      : [];
    if (stored.length === 0) {
      return { suggestion, evidence: [] };
    }
    const evidence = await buildClubEvidence(this.db, clubId);
    return {
      suggestion,
      evidence: verifySupportingRefs(stored, evidence),
    };
  }

  /** accept -> accepted */
  async accept(
    clubId: string,
    actorId: string | undefined,
    suggestionsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      suggestionsId,
      "accepted",
      correlationId,
    );
  }
  /** reject -> rejected */
  async reject(
    clubId: string,
    actorId: string | undefined,
    suggestionsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      suggestionsId,
      "rejected",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    suggestionsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, suggestionsId);
    if (!existing) {
      throw suggestionsNotFound(suggestionsId);
    }
    if (
      !isValidTransition(
        SUGGESTIONS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw suggestionsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SuggestionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, suggestionsId, {
        status: targetStatus,
      });
      if (!row) {
        throw suggestionsNotFound(suggestionsId);
      }

      await outbox.append(
        createSuggestionsEvent(
          targetStatus as keyof typeof suggestionsEventNames,
          toSuggestions(row),
          domainEventMeta(
            clubId,
            actorId,
            "suggestions",
            suggestionsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toSuggestions(updated);
  }

}

export async function getSuggestionsService(): Promise<SuggestionsService> {
  return new SuggestionsService(await getDatabaseClient());
}
