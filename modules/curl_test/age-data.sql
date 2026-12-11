-- Makes the demo club's rows look N days old so "stale / overdue / no update in 30 days" jobs fire.
-- Run as the owner/superuser (bypasses RLS and triggers). Re-run jobs afterwards.
-- usage: psql -d matchday -v days=45 -f age-data.sql
\set ON_ERROR_STOP on
SET session_replication_role = replica;   -- skip updated_at triggers
SELECT set_config('aging.days', :'days', false);
DO $$
DECLARE r record; d int := current_setting('aging.days')::int; n bigint := 0; c bigint;
BEGIN
  FOR r IN
    SELECT t.table_name,
           bool_or(c.column_name='created_at') AS has_c,
           bool_or(c.column_name='updated_at') AS has_u
    FROM information_schema.tables t
    JOIN information_schema.columns c USING (table_schema, table_name)
    WHERE t.table_schema='public' AND t.table_type='BASE TABLE'
      AND t.table_name IN (SELECT table_name FROM information_schema.columns WHERE table_schema='public' AND column_name='club_id')
      AND c.column_name IN ('created_at','updated_at')
      AND t.table_name NOT LIKE '%outbox%' AND t.table_name NOT LIKE '%migration%' AND t.table_name <> 'clubs'
    GROUP BY t.table_name
  LOOP
    EXECUTE format('UPDATE %I SET %s WHERE club_id = %L',
      r.table_name,
      concat_ws(', ',
        CASE WHEN r.has_c THEN format('created_at = created_at - interval ''%s days''', d) END,
        CASE WHEN r.has_u THEN format('updated_at = updated_at - interval ''%s days''', d) END),
      '11111111-1111-4111-8111-111111111111');
    GET DIAGNOSTICS c = ROW_COUNT; n := n + c;
  END LOOP;
  RAISE NOTICE 'aged % rows by % days', n, d;
END $$;
