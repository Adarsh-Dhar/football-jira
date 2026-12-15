// Multi-stage shared approval policies.
//
// The single-stage shared_approvals lifecycle (pending ->
// approved | rejected | cancelled) is extended with configurable
// approval chains:
//
//   shared_approval_policies - a named template bound to a
//     source_module, optionally gated by an amount threshold
//     (min_amount compared against payload.amount). Only ACTIVE
//     policies apply; the most specific (highest threshold) wins.
//
//   shared_approval_steps - one table serves both roles, kept
//     disjoint by CHECK: template rows carry policy_id with
//     approval_id NULL; per-approval instance rows carry
//     approval_id with policy_id NULL and snapshot the template
//     fields at request time, so editing a policy never rewrites
//     in-flight approvals. step_order defines sequencing: all
//     steps sharing an order form a parallel group that becomes
//     decidable once every lower order is fully approved.
//     required_approvals > 1 makes a step a quorum (parallel
//     sign-offs inside one stage); any single rejection fails the
//     step. approver_user_id pins a step to one user; NULL leaves
//     it open to any holder of shared.approvals.decide.
//     delegated_to_user_id records an explicit delegate who may
//     also decide the step.
//
//   shared_approval_decisions - append-only decision log, one row
//     per step decision, preserving who decided, when and why.
//
// shared_approvals gains policy_id for traceability back to the
// template that produced its steps. All tables carry club_id and
// are covered by the generic club_isolation RLS pass.

export const migration = {
  id: "020_shared_approval_policies",
  name: "Multi-stage shared approval policies, steps and decisions",
  up: [
    `CREATE TABLE shared_approval_policies (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      source_module text NOT NULL,
      min_amount numeric,
      active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX shared_approval_policies_lookup_idx
       ON shared_approval_policies (club_id, source_module, active)`,

    `CREATE TABLE shared_approval_steps (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      policy_id uuid REFERENCES shared_approval_policies(id)
        ON DELETE CASCADE,
      approval_id uuid REFERENCES shared_approvals(id)
        ON DELETE CASCADE,
      step_order integer NOT NULL,
      name text NOT NULL,
      approver_user_id uuid,
      required_approvals integer NOT NULL DEFAULT 1
        CHECK (required_approvals >= 1),
      delegated_to_user_id uuid,
      status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected', 'skipped')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CHECK ((policy_id IS NULL) <> (approval_id IS NULL))
    )`,
    `CREATE INDEX shared_approval_steps_policy_idx
       ON shared_approval_steps (club_id, policy_id, step_order)
       WHERE policy_id IS NOT NULL`,
    `CREATE INDEX shared_approval_steps_approval_idx
       ON shared_approval_steps (club_id, approval_id, step_order)
       WHERE approval_id IS NOT NULL`,

    `CREATE TABLE shared_approval_decisions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      approval_id uuid NOT NULL
        REFERENCES shared_approvals(id) ON DELETE CASCADE,
      step_id uuid NOT NULL
        REFERENCES shared_approval_steps(id) ON DELETE CASCADE,
      decided_by_user_id uuid,
      decision text NOT NULL
        CHECK (decision IN ('approved', 'rejected')),
      notes text,
      created_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX shared_approval_decisions_approval_idx
       ON shared_approval_decisions (club_id, approval_id, created_at)`,
    // One vote per (step, decider, decision): replayed decide calls
    // dedupe instead of double-counting toward a quorum. NULL
    // deciders (system actors) are exempt via the coalesce.
    `CREATE UNIQUE INDEX shared_approval_decisions_dedupe_idx
       ON shared_approval_decisions
         (step_id, COALESCE(decided_by_user_id, '00000000-0000-0000-0000-000000000000'::uuid), decision)`,

    `ALTER TABLE shared_approvals
       ADD COLUMN IF NOT EXISTS policy_id uuid
         REFERENCES shared_approval_policies(id) ON DELETE SET NULL`,
  ],
  down: [
    `ALTER TABLE shared_approvals
       DROP COLUMN IF EXISTS policy_id`,
    `DROP TABLE IF EXISTS shared_approval_decisions`,
    `DROP TABLE IF EXISTS shared_approval_steps`,
    `DROP TABLE IF EXISTS shared_approval_policies`,
  ],
} as const;
