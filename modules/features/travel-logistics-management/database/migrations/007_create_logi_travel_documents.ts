export const migration = {
  id: "007_create_logi_travel_documents",
  name: "Create logi_travel_documents",
  up: [
    `CREATE TABLE logi_travel_documents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      trip_id uuid NOT NULL,
      person_id uuid NOT NULL,
      doc_type text NOT NULL,
      expires_on date,
      status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'missing')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX logi_travel_documents_club_idx ON logi_travel_documents (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS logi_travel_documents"],
} as const;
