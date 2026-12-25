-- Enable RLS on all tenant-scoped tables
ALTER TABLE guidelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE epa_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE epa_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE bedside_procedures ENABLE ROW LEVEL SECURITY;
ALTER TABLE rotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE fellowship_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE on_call_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE wellness_checkins ENABLE ROW LEVEL SECURITY;

-- Policy: users can only see data from their tenant
CREATE POLICY tenant_isolation ON guidelines
  USING (hospital_id = current_setting('app.tenant_id')::uuid);

CREATE POLICY tenant_isolation ON case_logs
  USING (hospital_id = current_setting('app.tenant_id')::uuid);

CREATE POLICY tenant_isolation ON users
  USING (hospital_id = current_setting('app.tenant_id')::uuid);

CREATE POLICY tenant_isolation ON epa_requests
  USING (hospital_id = current_setting('app.tenant_id')::uuid);

CREATE POLICY tenant_isolation ON epa_assessments
  USING (hospital_id = current_setting('app.tenant_id')::uuid);

CREATE POLICY tenant_isolation ON bedside_procedures
  USING (hospital_id = current_setting('app.tenant_id')::uuid);

CREATE POLICY tenant_isolation ON rotations
  USING (hospital_id = current_setting('app.tenant_id')::uuid);

CREATE POLICY tenant_isolation ON fellowship_goals
  USING (hospital_id = current_setting('app.tenant_id')::uuid);

CREATE POLICY tenant_isolation ON publications
  USING (hospital_id = current_setting('app.tenant_id')::uuid);

CREATE POLICY tenant_isolation ON on_call_assignments
  USING (hospital_id = current_setting('app.tenant_id')::uuid);

CREATE POLICY tenant_isolation ON wellness_checkins
  USING (hospital_id = current_setting('app.tenant_id')::uuid);

-- NOTE: conference_deadlines and podcast_episodes are GLOBAL tables — no RLS needed.

-- Each API call must SET LOCAL app.tenant_id = $1 before queries
