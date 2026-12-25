-- Core lookups
CREATE INDEX idx_guidelines_hospital ON guidelines(hospital_id);
CREATE INDEX idx_contacts_hospital ON contacts(hospital_id, service);
CREATE INDEX idx_guidelines_specialty ON guidelines(hospital_id, specialty);
CREATE INDEX idx_guidelines_status ON guidelines(hospital_id, status);
CREATE INDEX idx_case_logs_user ON case_logs(user_id);
CREATE INDEX idx_case_logs_hospital ON case_logs(hospital_id);
CREATE INDEX idx_case_logs_attending ON case_logs(user_id, attending);
CREATE INDEX idx_case_logs_category ON case_logs(user_id, defined_category);
CREATE INDEX idx_case_logs_date ON case_logs(user_id, case_date DESC);
CREATE INDEX idx_users_hospital ON users(hospital_id);

-- EPA tracking
CREATE INDEX idx_epa_requests_case ON epa_requests(case_log_id);
CREATE INDEX idx_epa_requests_status ON epa_requests(hospital_id, status);
CREATE INDEX idx_epa_assessments_case ON epa_assessments(case_log_id);

-- Bedside procedures
CREATE INDEX idx_bedside_user ON bedside_procedures(user_id);
CREATE INDEX idx_bedside_hospital ON bedside_procedures(hospital_id);

-- Rotations
CREATE INDEX idx_rotations_user ON rotations(user_id, start_date DESC);
CREATE INDEX idx_rotations_current ON rotations(user_id, start_date, end_date);

-- Fellowship
CREATE INDEX idx_fellowship_user ON fellowship_goals(user_id);

-- Publications
CREATE INDEX idx_publications_user ON publications(user_id);
CREATE INDEX idx_publications_date ON publications(user_id, publication_date DESC);

-- On-call
CREATE INDEX idx_oncall_hospital ON on_call_assignments(hospital_id, shift_start, shift_end);
CREATE INDEX idx_oncall_service ON on_call_assignments(hospital_id, service, shift_start);

-- Wellness
CREATE INDEX idx_wellness_user ON wellness_checkins(user_id, checkin_date DESC);

-- Podcast (global)
CREATE INDEX idx_podcast_specialty ON podcast_episodes USING gin(specialty_tags);
CREATE INDEX idx_podcast_source ON podcast_episodes(source, published_at DESC);

-- Audit log (high-volume, append-only)
CREATE INDEX idx_audit_logs_tenant ON audit_logs(tenant_id, created_at DESC);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id, created_at DESC);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);

-- Phase 2: Full-text search
-- CREATE INDEX idx_guidelines_search ON guidelines USING gin(search_vector);

-- Phase 3: Semantic search
-- CREATE INDEX idx_guidelines_embedding ON guidelines USING ivfflat(embedding vector_cosine_ops);
