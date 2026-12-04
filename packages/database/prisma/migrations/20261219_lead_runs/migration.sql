-- Discovery runs, leads and review-only drafts. Nothing here sends or posts anything.
CREATE TABLE lead_runs (
 id uuid PRIMARY KEY,
 workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 product_id text NOT NULL,
 sources text[] NOT NULL DEFAULT '{}',
 queries text[] NOT NULL DEFAULT '{}',
 threads_scanned integer NOT NULL DEFAULT 0 CHECK(threads_scanned>=0),
 qualified integer NOT NULL DEFAULT 0 CHECK(qualified>=0),
 status text NOT NULL DEFAULT 'running' CHECK(status IN('running','completed','failed')),
 started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 finished_at timestamptz,
 UNIQUE(id,workspace_id)
);
CREATE INDEX lead_runs_lookup_idx ON lead_runs(workspace_id,started_at DESC);
CREATE TABLE leads (
 id uuid PRIMARY KEY,
 workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 run_id uuid NOT NULL,
 source text NOT NULL,
 external_id text NOT NULL,
 product_id text NOT NULL,
 url text NOT NULL CHECK(url LIKE 'https://%'),
 title text NOT NULL DEFAULT '',
 excerpt text NOT NULL DEFAULT '',
 author text NOT NULL DEFAULT '',
 posted_at timestamptz,
 score numeric(4,3) NOT NULL CHECK(score BETWEEN 0 AND 1),
 matched_terms text[] NOT NULL DEFAULT '{}',
 fit_reason text NOT NULL,
 status text NOT NULL DEFAULT 'new' CHECK(status IN('new','drafted','approved','rejected','contacted','replied')),
 draftable boolean NOT NULL DEFAULT true,
 draft_blocked_reason text,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(workspace_id,source,external_id,product_id),
 UNIQUE(id,workspace_id),
 FOREIGN KEY(run_id,workspace_id) REFERENCES lead_runs(id,workspace_id) ON DELETE CASCADE
);
CREATE INDEX leads_lookup_idx ON leads(workspace_id,run_id,score DESC);
CREATE TABLE lead_drafts (
 id uuid PRIMARY KEY,
 workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 lead_id uuid NOT NULL,
 body text NOT NULL,
 claims_used text[] NOT NULL DEFAULT '{}',
 fingerprint char(64) NOT NULL,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN('pending','approved','rejected')),
 status_note text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 decided_at timestamptz,
 UNIQUE(lead_id),
 FOREIGN KEY(lead_id,workspace_id) REFERENCES leads(id,workspace_id) ON DELETE CASCADE
);
