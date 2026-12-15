// Follow-up hardening for the 012 control-plane functions.
//
// 012 created the SECURITY DEFINER membership/invitation functions
// and revoked PUBLIC execute only from the three internal helpers.
// PostgreSQL grants EXECUTE on new functions to PUBLIC by default,
// so the seven mutation functions were still callable by any role
// holding a database connection - the app-level checks inside them
// are the only thing that stood between PUBLIC and a forged
// membership write. This migration revokes PUBLIC explicitly and
// re-asserts that ONLY matchday_app may execute them.
//
// It also replaces the unrestricted audit-read policy: audit rows
// are visible only to a live club administrator of the row's own
// club, verified inside the database against the actor identity the
// connection sets as app.actor_user_id.

const FN = (name: string) => `forge_${name}`;

const MUTATION_FUNCTIONS: ReadonlyArray<readonly [string, string]> = [
  ["set_active_club", "text,text,text,uuid"],
  [
    "update_member_grants",
    "text,text,text,uuid,text,text[],text[]",
  ],
  ["revoke_member", "text,text,text,uuid,text"],
  [
    "insert_first_membership",
    "text,text,text,uuid,uuid,text[],text[]",
  ],
  [
    "create_invitation",
    "text,text,text,uuid,text,text[],text[],uuid,timestamptz",
  ],
  ["revoke_invitation", "text,text,text,uuid,uuid"],
  ["redeem_invitation", "text,text,text,uuid,uuid,uuid"],
];

export const migration = {
  id: "014_forge_control_plane_grants",
  name: "Revoke PUBLIC execute on control-plane functions; authorised audit reads",
  up: [
    // ---------------------------------------------------------------
    // Actor-aware admin check for RLS. Reads the actor's internal
    // user id from the transaction-local app.actor_user_id setting
    // (set by the pg adapter from the authenticated principal) and
    // verifies - inside the database - that the actor holds a live
    // administrator membership of the given club. Fails closed when
    // no actor is set (background jobs, migrations).
    // ---------------------------------------------------------------
    `CREATE OR REPLACE FUNCTION ${FN("actor_is_club_admin")}(
       p_club uuid
     ) RETURNS boolean
     LANGUAGE sql STABLE SECURITY DEFINER
     SET search_path = public AS $$
       SELECT EXISTS (
         SELECT 1 FROM platform_forge_user_access
         WHERE club_ref = p_club
           AND internal_user_id =
             NULLIF(current_setting('app.actor_user_id', true), '')::uuid
           AND revoked_at IS NULL
           AND (
             roles @> ARRAY['admin']::text[]
             OR permissions @> ARRAY['*']::text[]
             OR permissions @> ARRAY['forge.club.manage']::text[]
           )
       )
     $$`,
    `REVOKE ALL ON FUNCTION ${FN("actor_is_club_admin")}(uuid)
       FROM PUBLIC`,
    `GRANT EXECUTE ON FUNCTION ${FN("actor_is_club_admin")}(uuid)
       TO matchday_app`,

    // ---------------------------------------------------------------
    // Audit reads: previously ANY matchday_app query could read the
    // whole audit trail (USING (true)). Now a row is visible only
    // when it belongs to the connection's current club AND the
    // actor is a live administrator of that club.
    // ---------------------------------------------------------------
    `DROP POLICY IF EXISTS platform_forge_access_audit_read
       ON platform_forge_access_audit`,
    `CREATE POLICY platform_forge_access_audit_read
       ON platform_forge_access_audit
       FOR SELECT TO matchday_app
       USING (
         club_ref IS NOT NULL
         AND club_ref = app_current_club_id()
         AND ${FN("actor_is_club_admin")}(club_ref)
       )`,

    // ---------------------------------------------------------------
    // PUBLIC must not execute the control-plane functions. The
    // matchday_app grants from 012 remain; re-assert them so this
    // migration is safe to run standalone.
    // ---------------------------------------------------------------
    ...MUTATION_FUNCTIONS.flatMap(([name, args]) => [
      `REVOKE ALL ON FUNCTION ${FN(name)}(${args}) FROM PUBLIC`,
      `GRANT EXECUTE ON FUNCTION ${FN(name)}(${args}) TO matchday_app`,
    ]),
    // Helpers stay internal too (012 already revoked these; kept
    // here so the invariant is explicit and idempotent).
    `REVOKE ALL ON FUNCTION ${FN("is_full_admin")}(text,text,text,uuid)
       FROM PUBLIC`,
    `REVOKE ALL ON FUNCTION ${FN("is_club_admin")}(text,text,text,uuid)
       FROM PUBLIC`,
    `REVOKE ALL ON FUNCTION ${FN("audit")}(text,text,uuid,text,text,text,jsonb)
       FROM PUBLIC`,
  ],
  down: [
    `DROP POLICY IF EXISTS platform_forge_access_audit_read
       ON platform_forge_access_audit`,
    `CREATE POLICY platform_forge_access_audit_read
       ON platform_forge_access_audit
       FOR SELECT TO matchday_app USING (true)`,
    `DROP FUNCTION IF EXISTS ${FN("actor_is_club_admin")}(uuid)`,
    // Restore the PostgreSQL default (PUBLIC execute) for the
    // mutation functions - the pre-014 exposure this fixes.
    ...MUTATION_FUNCTIONS.map(
      ([name, args]) =>
        `GRANT EXECUTE ON FUNCTION ${FN(name)}(${args}) TO PUBLIC`,
    ),
  ],
} as const;
