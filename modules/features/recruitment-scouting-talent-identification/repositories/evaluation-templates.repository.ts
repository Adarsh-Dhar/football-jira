import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import {
  allDefaultTemplates,
  templatePositionKey,
} from "../services/default-evaluation-templates.ts";

export interface EvaluationTemplateRow {
  id: string;
  club_id: string;
  position_key: string;
  name: string;
  version: number;
  description: string | null;
  is_active: boolean;
  is_system: boolean;
  created_by: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface EvaluationAttributeRow {
  id: string;
  club_id: string;
  template_id: string;
  attribute_key: string;
  name: string;
  category: string;
  description: string | null;
  weight: number;
  sort_order: number;
  is_required: boolean;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TemplateListOptions {
  positionKey?: string;
  activeOnly?: boolean;
  page: number;
  limit: number;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

export function toEvaluationTemplate(row: EvaluationTemplateRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    positionKey: row.position_key,
    name: row.name,
    version: row.version,
    description: row.description ?? undefined,
    isActive: row.is_active,
    isSystem: row.is_system,
    createdBy: row.created_by ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export function toEvaluationAttribute(row: EvaluationAttributeRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    templateId: row.template_id,
    key: row.attribute_key,
    name: row.name,
    category: row.category,
    description: row.description ?? undefined,
    weight: Number(row.weight),
    sortOrder: row.sort_order,
    required: row.is_required,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type EvaluationTemplate = ReturnType<typeof toEvaluationTemplate>;
export type EvaluationAttribute = ReturnType<typeof toEvaluationAttribute>;

export interface AttributeInput {
  key: string;
  name: string;
  category?: string;
  description?: string;
  weight?: number;
  sortOrder?: number;
  required?: boolean;
}

export class EvaluationTemplatesRepository {
  constructor(private readonly db: SqlClient) {}

  /**
   * Seed the built-in positional templates for a club when it has
   * none yet. Idempotent: existing templates are never overwritten,
   * so club edits survive restarts. Runs inside the caller's
   * transaction when one is provided.
   */
  async ensureSeeded(clubId: string): Promise<void> {
    const existing = await this.db.query<{ id: string }>(
      `SELECT id FROM recruit_scout_evaluation_templates
       WHERE club_id = $1 LIMIT 1`,
      [clubId],
    );
    if (existing.rows.length > 0) return;

    for (const template of allDefaultTemplates()) {
      const inserted = await this.db.query<EvaluationTemplateRow>(
        `INSERT INTO recruit_scout_evaluation_templates
           (club_id, position_key, name, version, description,
            is_active, is_system)
         VALUES ($1, $2, $3, 1, $4, true, true)
         ON CONFLICT (club_id, position_key, version) DO NOTHING
         RETURNING *`,
        [
          clubId,
          template.positionKey,
          template.name,
          template.description,
        ],
      );
      const row = inserted.rows[0];
      if (!row) continue;

      for (const [index, attribute] of template.attributes.entries()) {
        await this.db.query(
          `INSERT INTO recruit_scout_evaluation_attributes
             (club_id, template_id, attribute_key, name, category,
              description, weight, sort_order, is_required)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (template_id, attribute_key) DO NOTHING`,
          [
            clubId,
            row.id,
            attribute.key,
            attribute.name,
            attribute.category,
            attribute.description ?? null,
            attribute.weight,
            index,
            attribute.required,
          ],
        );
      }
    }
  }

  async list(
    clubId: string,
    options: TemplateListOptions,
  ): Promise<{ rows: EvaluationTemplateRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];
    if (options.positionKey) {
      params.push(options.positionKey);
      conditions.push(`position_key = $${params.length}`);
    }
    if (options.activeOnly) {
      conditions.push("is_active = true");
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<EvaluationTemplateRow>(
        `SELECT * FROM recruit_scout_evaluation_templates
         WHERE ${where}
         ORDER BY position_key, version DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count
         FROM recruit_scout_evaluation_templates
         WHERE ${where}`,
        params,
      ),
    ]);
    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  async findById(
    clubId: string,
    templateId: string,
  ): Promise<EvaluationTemplateRow | null> {
    const result = await this.db.query<EvaluationTemplateRow>(
      `SELECT * FROM recruit_scout_evaluation_templates
       WHERE club_id = $1 AND id = $2`,
      [clubId, templateId],
    );
    return result.rows[0] ?? null;
  }

  /** Active template for a position key (latest version). */
  async findActiveForPosition(
    clubId: string,
    positionKey: string,
  ): Promise<EvaluationTemplateRow | null> {
    const result = await this.db.query<EvaluationTemplateRow>(
      `SELECT * FROM recruit_scout_evaluation_templates
       WHERE club_id = $1 AND position_key = $2 AND is_active = true
       ORDER BY version DESC
       LIMIT 1`,
      [clubId, positionKey],
    );
    return result.rows[0] ?? null;
  }

  async listAttributes(
    clubId: string,
    templateId: string,
  ): Promise<EvaluationAttributeRow[]> {
    const result = await this.db.query<EvaluationAttributeRow>(
      `SELECT * FROM recruit_scout_evaluation_attributes
       WHERE club_id = $1 AND template_id = $2
       ORDER BY sort_order, attribute_key`,
      [clubId, templateId],
    );
    return result.rows;
  }

  async create(input: {
    clubId: string;
    positionKey: string;
    name: string;
    description?: string;
    createdBy?: string;
    attributes: AttributeInput[];
  }): Promise<{ template: EvaluationTemplateRow; attributes: EvaluationAttributeRow[] }> {
    // Callers wrap multi-statement writes in withTransaction when
    // atomicity matters; this method is also safe to call directly.
    return this.insertTemplate(this.db, input);
  }

  private async insertTemplate(
    db: SqlClient,
    input: {
      clubId: string;
      positionKey: string;
      name: string;
      description?: string;
      createdBy?: string;
      attributes: AttributeInput[];
    },
  ): Promise<{ template: EvaluationTemplateRow; attributes: EvaluationAttributeRow[] }> {
    const versionResult = await db.query<{ next: number }>(
      `SELECT COALESCE(MAX(version), 0) + 1 AS next
       FROM recruit_scout_evaluation_templates
       WHERE club_id = $1 AND position_key = $2`,
      [input.clubId, input.positionKey],
    );
    const version = Number(versionResult.rows[0]?.next ?? 1);

    const templateResult = await db.query<EvaluationTemplateRow>(
      `INSERT INTO recruit_scout_evaluation_templates
         (club_id, position_key, name, version, description,
          is_active, is_system, created_by)
       VALUES ($1, $2, $3, $4, $5, false, false, $6)
       RETURNING *`,
      [
        input.clubId,
        input.positionKey,
        input.name,
        version,
        input.description ?? null,
        input.createdBy ?? null,
      ],
    );
    const template = templateResult.rows[0];
    if (!template) {
      throw databaseError("Failed to create evaluation template");
    }

    const attributes: EvaluationAttributeRow[] = [];
    for (const [index, attribute] of input.attributes.entries()) {
      const result = await db.query<EvaluationAttributeRow>(
        `INSERT INTO recruit_scout_evaluation_attributes
           (club_id, template_id, attribute_key, name, category,
            description, weight, sort_order, is_required)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          input.clubId,
          template.id,
          attribute.key,
          attribute.name,
          attribute.category ?? "general",
          attribute.description ?? null,
          attribute.weight ?? 1,
          attribute.sortOrder ?? index,
          attribute.required ?? false,
        ],
      );
      const row = result.rows[0];
      if (row) attributes.push(row);
    }

    return { template, attributes };
  }

  /**
   * Replace a template's editable fields and its attribute list.
   * Attributes are deleted and re-inserted; report rating snapshots
   * keep their own copies so history is unaffected.
   */
  async update(
    clubId: string,
    templateId: string,
    fields: {
      name?: string;
      description?: string;
      isActive?: boolean;
      attributes?: AttributeInput[];
    },
  ): Promise<{
    template: EvaluationTemplateRow;
    attributes: EvaluationAttributeRow[];
  } | null> {
    const existing = await this.findById(clubId, templateId);
    if (!existing) return null;

    const sets: string[] = [];
    const params: unknown[] = [clubId, templateId];
    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };
    if (fields.name !== undefined) push("name", fields.name);
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (fields.isActive !== undefined) push("is_active", fields.isActive);
    push("updated_at", new Date().toISOString());

    const updated = await this.db.query<EvaluationTemplateRow>(
      `UPDATE recruit_scout_evaluation_templates
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    const template = updated.rows[0];
    if (!template) return null;

    if (fields.attributes) {
      await this.db.query(
        `DELETE FROM recruit_scout_evaluation_attributes
         WHERE club_id = $1 AND template_id = $2`,
        [clubId, templateId],
      );
      const attributes: EvaluationAttributeRow[] = [];
      for (const [index, attribute] of fields.attributes.entries()) {
        const result = await this.db.query<EvaluationAttributeRow>(
          `INSERT INTO recruit_scout_evaluation_attributes
             (club_id, template_id, attribute_key, name, category,
              description, weight, sort_order, is_required)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           RETURNING *`,
          [
            clubId,
            templateId,
            attribute.key,
            attribute.name,
            attribute.category ?? "general",
            attribute.description ?? null,
            attribute.weight ?? 1,
            attribute.sortOrder ?? index,
            attribute.required ?? false,
          ],
        );
        const row = result.rows[0];
        if (row) attributes.push(row);
      }
      return { template, attributes };
    }

    return { template, attributes: await this.listAttributes(clubId, templateId) };
  }

  /**
   * Activate one template version and deactivate every other version
   * of the same position key so only one is ever "current".
   */
  async activate(
    clubId: string,
    templateId: string,
  ): Promise<EvaluationTemplateRow | null> {
    const existing = await this.findById(clubId, templateId);
    if (!existing) return null;

    await this.db.query(
      `UPDATE recruit_scout_evaluation_templates
       SET is_active = false, updated_at = now()
       WHERE club_id = $1 AND position_key = $2 AND id <> $3`,
      [clubId, existing.position_key, templateId],
    );
    const result = await this.db.query<EvaluationTemplateRow>(
      `UPDATE recruit_scout_evaluation_templates
       SET is_active = true, updated_at = now()
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      [clubId, templateId],
    );
    return result.rows[0] ?? null;
  }

  /** Resolve the template a target should be evaluated against. */
  async resolveForPosition(
    clubId: string,
    position: string | null | undefined,
  ): Promise<EvaluationTemplateRow | null> {
    const positionKey = templatePositionKey(position);
    return this.findActiveForPosition(clubId, positionKey);
  }
}
