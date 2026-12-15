// Control-plane security for Forge identity tables.
//
// platform_forge_user_access and platform_forge_club_invitations are
// GLOBAL identity-control tables, not club-owned tenant tables. The
// broad INSERT/UPDATE policies installed by migrations 007-009 let
// the app role rewrite ANY club's memberships and invitations with a
// single SQL statement. This migration replaces them with
// SECURITY DEFINER functions that:
//
//   - take the verified (installation_id, cloud_id, account_id)
//     triple as explicit parameters - never a session variable the
//     app connection could set for itself;
//   - re-verify, inside the database, that the actor is a live
//     administrator of the target club before mutating;
//   - enforce the "last full administrator" invariant atomically;
//   - append an audit row to platform_forge_access_audit inside the
//     same transaction as the mutation.
//
// The functions are owned by the migration (owner) role, which is
// the only role permitted to bypass the forced RLS on these tables.
// matchday_app keeps SELECT (policies unchanged) but loses every
// direct write path: with no INSERT/UPDATE policy, RLS denies the
// write even though table grants exist.
//
// Every membership or invitation change MUST go through these
// functions; the route layer additionally performs Forge token
// verification and permission-delegation checks before calling.

const FN = (name: string) => `forge_${name}`;

export const migration = {
  id: "012_forge_control_plane_security",
  name: "Security-definer control-plane functions and access audit trail",
  up: [
    // ---------------------------------------------------------------
    // Audit trail. Readable by the app role (route layer decides who
    // may view it); writable ONLY by the security-definer functions
    // below - there is deliberately no INSERT/UPDATE/DELETE policy.
    // ---------------------------------------------------------------
    `CREATE TABLE platform_forge_access_audit (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      installation_id text NOT NULL,
      cloud_id text NOT NULL,
      club_ref uuid,
      actor_account_id text,
      action text NOT NULL,
      target_account_id text,
      detail jsonb,
      created_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX platform_forge_access_audit_club_idx
       ON platform_forge_access_audit (
         installation_id, cloud_id, club_ref, created_at
       )`,
    `ALTER TABLE platform_forge_access_audit ENABLE ROW LEVEL SECURITY`,
    `ALTER TABLE platform_forge_access_audit FORCE ROW LEVEL SECURITY`,
    `CREATE POLICY platform_forge_access_audit_read
       ON platform_forge_access_audit
       FOR SELECT TO matchday_app USING (true)`,

    // ---------------------------------------------------------------
    // Internal helpers (not granted to the app role directly).
    // ---------------------------------------------------------------
    `CREATE OR REPLACE FUNCTION ${FN("is_full_admin")}(
       p_inst text, p_cloud text, p_account text, p_club uuid
     ) RETURNS boolean
     LANGUAGE sql STABLE SECURITY DEFINER
     SET search_path = public AS $$
       SELECT EXISTS (
         SELECT 1 FROM platform_forge_user_access
         WHERE installation_id = p_inst
           AND cloud_id = p_cloud
           AND atlassian_account_id = p_account
           AND club_ref = p_club
           AND revoked_at IS NULL
           AND (
             roles @> ARRAY['admin']::text[]
             OR permissions @> ARRAY['*']::text[]
           )
       )
     $$`,

    `CREATE OR REPLACE FUNCTION ${FN("is_club_admin")}(
       p_inst text, p_cloud text, p_account text, p_club uuid
     ) RETURNS boolean
     LANGUAGE sql STABLE SECURITY DEFINER
     SET search_path = public AS $$
       SELECT EXISTS (
         SELECT 1 FROM platform_forge_user_access
         WHERE installation_id = p_inst
           AND cloud_id = p_cloud
           AND atlassian_account_id = p_account
           AND club_ref = p_club
           AND revoked_at IS NULL
           AND (
             roles @> ARRAY['admin']::text[]
             OR permissions @> ARRAY['*']::text[]
             OR permissions @> ARRAY['forge.club.manage']::text[]
           )
       )
     $$`,

    `CREATE OR REPLACE FUNCTION ${FN("audit")}(
       p_inst text, p_cloud text, p_club uuid,
       p_actor text, p_action text, p_target text, p_detail jsonb
     ) RETURNS void
     LANGUAGE sql SECURITY DEFINER
     SET search_path = public AS $$
       INSERT INTO platform_forge_access_audit (
         installation_id, cloud_id, club_ref,
         actor_account_id, action, target_account_id, detail
       ) VALUES (
         p_inst, p_cloud, p_club,
         p_actor, p_action, p_target, p_detail
       )
     $$`,

    // ---------------------------------------------------------------
    // Membership mutations.
    // ---------------------------------------------------------------

    // Atomically switch the caller's persisted active club. Only the
    // account's own rows are touched; the target must be a live
    // membership of that same account.
    `CREATE OR REPLACE FUNCTION ${FN("set_active_club")}(
       p_inst text, p_cloud text, p_account text, p_club uuid
     ) RETURNS uuid
     LANGUAGE plpgsql SECURITY DEFINER
     SET search_path = public AS $$
     DECLARE
       v_club uuid;
     BEGIN
       SELECT club_ref INTO v_club
       FROM platform_forge_user_access
       WHERE installation_id = p_inst
         AND cloud_id = p_cloud
         AND atlassian_account_id = p_account
         AND club_ref = p_club
         AND revoked_at IS NULL;

       IF v_club IS NULL THEN
         RETURN NULL;
       END IF;

       UPDATE platform_forge_user_access f
       SET is_active = (f.club_ref = p_club),
           updated_at = now()
       WHERE f.installation_id = p_inst
         AND f.cloud_id = p_cloud
         AND f.atlassian_account_id = p_account
         AND f.revoked_at IS NULL;

       PERFORM ${FN("audit")}(
         p_inst, p_cloud, p_club, p_account,
         'membership.active_changed', p_account,
         jsonb_build_object('club_ref', p_club)
       );

       RETURN v_club;
     END
     $$`,

    // Update a member's roles/permissions. The actor must be a live
    // club administrator; granting admin requires the actor to be a
    // FULL administrator; modifying or demoting a full administrator
    // also requires a full administrator; the club can never be left
    // without one.
    `CREATE OR REPLACE FUNCTION ${FN("update_member_grants")}(
       p_inst text, p_cloud text, p_actor text,
       p_club uuid, p_target text,
       p_roles text[], p_permissions text[]
     ) RETURNS SETOF platform_forge_user_access
     LANGUAGE plpgsql SECURITY DEFINER
     SET search_path = public AS $$
     DECLARE
       v_target platform_forge_user_access%ROWTYPE;
       v_target_is_admin boolean;
       v_new_is_admin boolean;
       v_actor_is_admin boolean;
       v_other_admins integer;
     BEGIN
       IF p_actor = p_target THEN
         RAISE EXCEPTION 'cannot modify own membership grants'
           USING ERRCODE = '42501';
       END IF;

       IF NOT ${FN("is_club_admin")}(p_inst, p_cloud, p_actor, p_club) THEN
         RAISE EXCEPTION 'actor is not an administrator of this club'
           USING ERRCODE = '42501';
       END IF;

       SELECT * INTO v_target
       FROM platform_forge_user_access
       WHERE installation_id = p_inst
         AND cloud_id = p_cloud
         AND atlassian_account_id = p_target
         AND club_ref = p_club
         AND revoked_at IS NULL
       FOR UPDATE;

       IF NOT FOUND THEN
         RETURN;
       END IF;

       v_target_is_admin :=
         v_target.roles @> ARRAY['admin']::text[]
         OR v_target.permissions @> ARRAY['*']::text[];
       v_new_is_admin :=
         p_roles @> ARRAY['admin']::text[]
         OR p_permissions @> ARRAY['*']::text[];
       v_actor_is_admin :=
         ${FN("is_full_admin")}(p_inst, p_cloud, p_actor, p_club);

       -- Only a full administrator may touch administrator grants.
       IF (v_target_is_admin OR v_new_is_admin) AND NOT v_actor_is_admin THEN
         RAISE EXCEPTION
           'only a full administrator can grant or modify administrator access'
           USING ERRCODE = '42501';
       END IF;

       -- Demoting the last full administrator would lock the club out.
       IF v_target_is_admin AND NOT v_new_is_admin THEN
         SELECT count(*) INTO v_other_admins
         FROM platform_forge_user_access
         WHERE installation_id = p_inst
           AND cloud_id = p_cloud
           AND club_ref = p_club
           AND revoked_at IS NULL
           AND atlassian_account_id <> p_target
           AND (
             roles @> ARRAY['admin']::text[]
             OR permissions @> ARRAY['*']::text[]
           );
         IF v_other_admins = 0 THEN
           RAISE EXCEPTION
             'cannot remove the club''s last full administrator'
             USING ERRCODE = '23514';
         END IF;
       END IF;

       RETURN QUERY
       UPDATE platform_forge_user_access
       SET roles = p_roles,
           permissions = p_permissions,
           updated_at = now()
       WHERE installation_id = p_inst
         AND cloud_id = p_cloud
         AND atlassian_account_id = p_target
         AND club_ref = p_club
         AND revoked_at IS NULL
       RETURNING *;

       PERFORM ${FN("audit")}(
         p_inst, p_cloud, p_club, p_actor,
         'membership.grants_updated', p_target,
         jsonb_build_object('roles', p_roles, 'permissions', p_permissions)
       );
     END
     $$`,

    // Revoke a membership. Keeps the row (revoked_at) for history.
    `CREATE OR REPLACE FUNCTION ${FN("revoke_member")}(
       p_inst text, p_cloud text, p_actor text,
       p_club uuid, p_target text
     ) RETURNS boolean
     LANGUAGE plpgsql SECURITY DEFINER
     SET search_path = public AS $$
     DECLARE
       v_target platform_forge_user_access%ROWTYPE;
       v_target_is_admin boolean;
       v_actor_is_admin boolean;
       v_other_admins integer;
       v_updated integer;
     BEGIN
       IF p_actor = p_target THEN
         RAISE EXCEPTION 'cannot revoke own membership'
           USING ERRCODE = '42501';
       END IF;

       IF NOT ${FN("is_club_admin")}(p_inst, p_cloud, p_actor, p_club) THEN
         RAISE EXCEPTION 'actor is not an administrator of this club'
           USING ERRCODE = '42501';
       END IF;

       SELECT * INTO v_target
       FROM platform_forge_user_access
       WHERE installation_id = p_inst
         AND cloud_id = p_cloud
         AND atlassian_account_id = p_target
         AND club_ref = p_club
         AND revoked_at IS NULL
       FOR UPDATE;

       IF NOT FOUND THEN
         RETURN false;
       END IF;

       v_target_is_admin :=
         v_target.roles @> ARRAY['admin']::text[]
         OR v_target.permissions @> ARRAY['*']::text[];

       IF v_target_is_admin THEN
         v_actor_is_admin :=
           ${FN("is_full_admin")}(p_inst, p_cloud, p_actor, p_club);
         IF NOT v_actor_is_admin THEN
           RAISE EXCEPTION
             'only a full administrator can revoke an administrator'
             USING ERRCODE = '42501';
         END IF;

         SELECT count(*) INTO v_other_admins
         FROM platform_forge_user_access
         WHERE installation_id = p_inst
           AND cloud_id = p_cloud
           AND club_ref = p_club
           AND revoked_at IS NULL
           AND atlassian_account_id <> p_target
           AND (
             roles @> ARRAY['admin']::text[]
             OR permissions @> ARRAY['*']::text[]
           );
         IF v_other_admins = 0 THEN
           RAISE EXCEPTION
             'cannot remove the club''s last full administrator'
             USING ERRCODE = '23514';
         END IF;
       END IF;

       UPDATE platform_forge_user_access
       SET is_active = false,
           revoked_at = now(),
           updated_at = now()
       WHERE installation_id = p_inst
         AND cloud_id = p_cloud
         AND atlassian_account_id = p_target
         AND club_ref = p_club
         AND revoked_at IS NULL;
       GET DIAGNOSTICS v_updated = ROW_COUNT;

       PERFORM ${FN("audit")}(
         p_inst, p_cloud, p_club, p_actor,
         'membership.revoked', p_target,
         jsonb_build_object('was_active', v_target.is_active)
       );

       RETURN v_updated > 0;
     END
     $$`,

    // Insert the FIRST membership of a brand-new club (the creator
    // becomes its administrator). Refuses to run when the club
    // already has any live membership, so it can never be used to
    // hijack an existing club.
    `CREATE OR REPLACE FUNCTION ${FN("insert_first_membership")}(
       p_inst text, p_cloud text, p_account text,
       p_club uuid, p_internal_user_id uuid,
       p_roles text[], p_permissions text[]
     ) RETURNS void
     LANGUAGE plpgsql SECURITY DEFINER
     SET search_path = public AS $$
     BEGIN
       IF EXISTS (
         SELECT 1 FROM platform_forge_user_access
         WHERE club_ref = p_club AND revoked_at IS NULL
       ) THEN
         RAISE EXCEPTION
           'club already has memberships; use invitation flow'
           USING ERRCODE = '23505';
       END IF;

       INSERT INTO platform_forge_user_access (
         installation_id, cloud_id, atlassian_account_id,
         internal_user_id, club_ref, roles, permissions, is_active
       ) VALUES (
         p_inst, p_cloud, p_account, p_internal_user_id,
         p_club, p_roles, p_permissions, true
       )
       ON CONFLICT (installation_id, atlassian_account_id, club_ref)
       DO UPDATE SET
         roles = EXCLUDED.roles,
         permissions = EXCLUDED.permissions,
         revoked_at = NULL,
         updated_at = now();

       PERFORM ${FN("audit")}(
         p_inst, p_cloud, p_club, p_account,
         'membership.created', p_account,
         jsonb_build_object('roles', p_roles, 'permissions', p_permissions)
       );
     END
     $$`,

    // ---------------------------------------------------------------
    // Invitation mutations. The actor must be a live club
    // administrator; granting admin still requires full admin (the
    // route performs the delegation check; this re-verifies the
    // administrator precondition inside the database).
    // ---------------------------------------------------------------
    `CREATE OR REPLACE FUNCTION ${FN("create_invitation")}(
       p_inst text, p_cloud text, p_actor_account text,
       p_club uuid, p_invitee_account text,
       p_roles text[], p_permissions text[],
       p_invited_by_user_id uuid, p_expires_at timestamptz
     ) RETURNS TABLE (id uuid, expires_at timestamptz)
     LANGUAGE plpgsql SECURITY DEFINER
     SET search_path = public AS $$
     DECLARE
       v_actor_is_admin boolean;
     BEGIN
       IF NOT ${FN("is_club_admin")}(p_inst, p_cloud, p_actor_account, p_club) THEN
         RAISE EXCEPTION 'actor is not an administrator of this club'
           USING ERRCODE = '42501';
       END IF;

       IF (p_roles @> ARRAY['admin']::text[]
           OR p_permissions @> ARRAY['*']::text[])
          AND NOT ${FN("is_full_admin")}(p_inst, p_cloud, p_actor_account, p_club)
       THEN
         RAISE EXCEPTION
           'only a full administrator can grant administrator access'
           USING ERRCODE = '42501';
       END IF;

       RETURN QUERY
       INSERT INTO platform_forge_club_invitations (
         installation_id, cloud_id, invitee_account_id, club_ref,
         roles, permissions, invited_by_user_id, expires_at
       ) VALUES (
         p_inst, p_cloud, p_invitee_account, p_club,
         p_roles, p_permissions, p_invited_by_user_id, p_expires_at
       )
       RETURNING platform_forge_club_invitations.id,
                 platform_forge_club_invitations.expires_at;

       PERFORM ${FN("audit")}(
         p_inst, p_cloud, p_club, p_actor_account,
         'invitation.created', p_invitee_account,
         jsonb_build_object('roles', p_roles, 'permissions', p_permissions)
       );
     END
     $$`,

    `CREATE OR REPLACE FUNCTION ${FN("revoke_invitation")}(
       p_inst text, p_cloud text, p_actor_account text,
       p_invitation_id uuid, p_club uuid
     ) RETURNS boolean
     LANGUAGE plpgsql SECURITY DEFINER
     SET search_path = public AS $$
     DECLARE
       v_updated integer;
     BEGIN
       IF NOT ${FN("is_club_admin")}(p_inst, p_cloud, p_actor_account, p_club) THEN
         RAISE EXCEPTION 'actor is not an administrator of this club'
           USING ERRCODE = '42501';
       END IF;

       UPDATE platform_forge_club_invitations
       SET revoked_at = now()
       WHERE id = p_invitation_id
         AND installation_id = p_inst
         AND cloud_id = p_cloud
         AND club_ref = p_club
         AND accepted_at IS NULL
         AND revoked_at IS NULL;
       GET DIAGNOSTICS v_updated = ROW_COUNT;

       IF v_updated > 0 THEN
         PERFORM ${FN("audit")}(
           p_inst, p_cloud, p_club, p_actor_account,
           'invitation.revoked', NULL,
           jsonb_build_object('invitation_id', p_invitation_id)
         );
       END IF;

       RETURN v_updated > 0;
     END
     $$`,

    // Redeem a pending invitation and create the membership in ONE
    // statement. Roles/permissions come from the stored invitation -
    // they can never be expanded by the caller at redemption time.
    // Expired, revoked, already-accepted or foreign-triple
    // invitations simply match nothing and return NULL.
    `CREATE OR REPLACE FUNCTION ${FN("redeem_invitation")}(
       p_inst text, p_cloud text, p_account text,
       p_invitation_id uuid, p_club uuid,
       p_internal_user_id uuid
     ) RETURNS uuid
     LANGUAGE plpgsql SECURITY DEFINER
     SET search_path = public AS $$
     DECLARE
       v_club uuid;
     BEGIN
       WITH invitation AS (
         UPDATE platform_forge_club_invitations i
         SET accepted_at = now()
         WHERE i.id = (
           SELECT id
           FROM platform_forge_club_invitations
           WHERE installation_id = p_inst
             AND cloud_id = p_cloud
             AND invitee_account_id = p_account
             AND accepted_at IS NULL
             AND revoked_at IS NULL
             AND expires_at > now()
             AND (p_invitation_id IS NULL OR id = p_invitation_id)
             AND (p_club IS NULL OR club_ref = p_club)
           ORDER BY created_at
           LIMIT 1
           FOR UPDATE
         )
         RETURNING i.club_ref, i.roles, i.permissions
       ), inserted AS (
         INSERT INTO platform_forge_user_access (
           installation_id, cloud_id, atlassian_account_id,
           internal_user_id, club_ref, roles, permissions, is_active
         )
         SELECT p_inst, p_cloud, p_account, p_internal_user_id,
                club_ref, roles, permissions,
                NOT EXISTS (
                  SELECT 1
                  FROM platform_forge_user_access a
                  WHERE a.installation_id = p_inst
                    AND a.cloud_id = p_cloud
                    AND a.atlassian_account_id = p_account
                    AND a.is_active
                    AND a.revoked_at IS NULL
                )
         FROM invitation
         ON CONFLICT (installation_id, atlassian_account_id, club_ref)
         DO UPDATE SET
           roles = EXCLUDED.roles,
           permissions = EXCLUDED.permissions,
           revoked_at = NULL,
           updated_at = now()
         RETURNING club_ref
       )
       SELECT club_ref INTO v_club FROM inserted;

       IF v_club IS NOT NULL THEN
         PERFORM ${FN("audit")}(
           p_inst, p_cloud, v_club, p_account,
           'membership.created_via_invitation', p_account,
           NULL
         );
       END IF;

       RETURN v_club;
     END
     $$`,

    // ---------------------------------------------------------------
    // Retire the broad write policies. SELECT policies stay.
    // ---------------------------------------------------------------
    `DROP POLICY IF EXISTS platform_forge_user_access_insert
       ON platform_forge_user_access`,
    `DROP POLICY IF EXISTS platform_forge_user_access_update
       ON platform_forge_user_access`,
    `DROP POLICY IF EXISTS platform_forge_club_invitations_insert
       ON platform_forge_club_invitations`,
    `DROP POLICY IF EXISTS platform_forge_club_invitations_update
       ON platform_forge_club_invitations`,

    // The app role may EXECUTE the control-plane functions; the
    // helpers stay internal (default PUBLIC execute is revoked and
    // re-granted selectively below).
    `REVOKE ALL ON FUNCTION ${FN("is_full_admin")}(text,text,text,uuid)
       FROM PUBLIC`,
    `REVOKE ALL ON FUNCTION ${FN("is_club_admin")}(text,text,text,uuid)
       FROM PUBLIC`,
    `REVOKE ALL ON FUNCTION ${FN("audit")}(text,text,uuid,text,text,text,jsonb)
       FROM PUBLIC`,
    `GRANT EXECUTE ON FUNCTION ${FN("set_active_club")}(text,text,text,uuid)
       TO matchday_app`,
    `GRANT EXECUTE ON FUNCTION ${FN("update_member_grants")}(text,text,text,uuid,text,text[],text[])
       TO matchday_app`,
    `GRANT EXECUTE ON FUNCTION ${FN("revoke_member")}(text,text,text,uuid,text)
       TO matchday_app`,
    `GRANT EXECUTE ON FUNCTION ${FN("insert_first_membership")}(text,text,text,uuid,uuid,text[],text[])
       TO matchday_app`,
    `GRANT EXECUTE ON FUNCTION ${FN("create_invitation")}(text,text,text,uuid,text,text[],text[],uuid,timestamptz)
       TO matchday_app`,
    `GRANT EXECUTE ON FUNCTION ${FN("revoke_invitation")}(text,text,text,uuid,uuid)
       TO matchday_app`,
    `GRANT EXECUTE ON FUNCTION ${FN("redeem_invitation")}(text,text,text,uuid,uuid,uuid)
       TO matchday_app`,
    `GRANT EXECUTE ON FUNCTION ${FN("is_club_admin")}(text,text,text,uuid)
       TO matchday_app`,
    `GRANT EXECUTE ON FUNCTION ${FN("is_full_admin")}(text,text,text,uuid)
       TO matchday_app`,
  ],
  down: [
    `REVOKE EXECUTE ON FUNCTION ${FN("set_active_club")}(text,text,text,uuid)
       FROM matchday_app`,
    `REVOKE EXECUTE ON FUNCTION ${FN("update_member_grants")}(text,text,text,uuid,text,text[],text[])
       FROM matchday_app`,
    `REVOKE EXECUTE ON FUNCTION ${FN("revoke_member")}(text,text,text,uuid,text)
       FROM matchday_app`,
    `REVOKE EXECUTE ON FUNCTION ${FN("insert_first_membership")}(text,text,text,uuid,uuid,text[],text[])
       FROM matchday_app`,
    `REVOKE EXECUTE ON FUNCTION ${FN("create_invitation")}(text,text,text,uuid,text,text[],text[],uuid,timestamptz)
       FROM matchday_app`,
    `REVOKE EXECUTE ON FUNCTION ${FN("revoke_invitation")}(text,text,text,uuid,uuid)
       FROM matchday_app`,
    `REVOKE EXECUTE ON FUNCTION ${FN("redeem_invitation")}(text,text,text,uuid,uuid,uuid)
       FROM matchday_app`,
    `DROP FUNCTION IF EXISTS ${FN("redeem_invitation")}(text,text,text,uuid,uuid,uuid)`,
    `DROP FUNCTION IF EXISTS ${FN("revoke_invitation")}(text,text,text,uuid,uuid)`,
    `DROP FUNCTION IF EXISTS ${FN("create_invitation")}(text,text,text,uuid,text,text[],text[],uuid,timestamptz)`,
    `DROP FUNCTION IF EXISTS ${FN("insert_first_membership")}(text,text,text,uuid,uuid,text[],text[])`,
    `DROP FUNCTION IF EXISTS ${FN("revoke_member")}(text,text,text,uuid,text)`,
    `DROP FUNCTION IF EXISTS ${FN("update_member_grants")}(text,text,text,uuid,text,text[],text[])`,
    `DROP FUNCTION IF EXISTS ${FN("set_active_club")}(text,text,text,uuid)`,
    `DROP FUNCTION IF EXISTS ${FN("audit")}(text,text,uuid,text,text,text,jsonb)`,
    `DROP FUNCTION IF EXISTS ${FN("is_club_admin")}(text,text,text,uuid)`,
    `DROP FUNCTION IF EXISTS ${FN("is_full_admin")}(text,text,text,uuid)`,
    // Restore the broad policies so the pre-012 code paths keep working.
    `CREATE POLICY platform_forge_user_access_insert
       ON platform_forge_user_access FOR INSERT WITH CHECK (true)`,
    `CREATE POLICY platform_forge_user_access_update
       ON platform_forge_user_access FOR UPDATE USING (true) WITH CHECK (true)`,
    `CREATE POLICY platform_forge_club_invitations_insert
       ON platform_forge_club_invitations FOR INSERT WITH CHECK (true)`,
    `CREATE POLICY platform_forge_club_invitations_update
       ON platform_forge_club_invitations FOR UPDATE USING (true) WITH CHECK (true)`,
    `DROP TABLE IF EXISTS platform_forge_access_audit`,
  ],
} as const;
