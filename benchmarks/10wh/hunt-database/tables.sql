CREATE TABLE hospitals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subdomain varchar(63) UNIQUE NOT NULL,
  name varchar(255) NOT NULL,
  logo_url text,
  allowed_domains text[],
  created_at timestamp DEFAULT now() NOT NULL
);
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(255) NOT NULL,
  name varchar(255),
  role varchar(50) DEFAULT 'resident' NOT NULL,
  pgy_year integer,
  current_rotation_id uuid,
  fellowship_goal varchar(100),
  orcid_id varchar(50),
  program_name varchar(255),
  hospital_id uuid NOT NULL REFERENCES hospitals(id),
  last_active_at timestamp,
  created_at timestamp DEFAULT now() NOT NULL,
  UNIQUE(email, hospital_id)
);
CREATE TABLE magic_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(255) NOT NULL,
  token varchar(255) UNIQUE NOT NULL,
  hospital_id uuid NOT NULL REFERENCES hospitals(id),
  expires_at timestamp NOT NULL,
  used_at timestamp,
  created_at timestamp DEFAULT now() NOT NULL
);
CREATE TABLE guidelines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(500) NOT NULL,
  content text,
  specialty varchar(100) NOT NULL,
  version integer DEFAULT 1 NOT NULL,
  status varchar(20) DEFAULT 'draft' NOT NULL,
  pdf_url text,
  tags text[],
  evidence_strength varchar(20),
  hospital_id uuid NOT NULL REFERENCES hospitals(id),
  created_by uuid REFERENCES users(id),
  updated_at timestamp DEFAULT now() NOT NULL,
  created_at timestamp DEFAULT now() NOT NULL
);
CREATE TABLE ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guideline_id uuid NOT NULL REFERENCES guidelines(id),
  user_id uuid NOT NULL REFERENCES users(id),
  score integer NOT NULL,
  comment text,
  created_at timestamp DEFAULT now() NOT NULL,
  UNIQUE(guideline_id, user_id)
);
CREATE TABLE contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(255) NOT NULL,
  title varchar(255),
  service varchar(100) NOT NULL,
  email varchar(255),
  phone varchar(50),
  pager varchar(50),
  role_type varchar(50),
  is_active boolean DEFAULT true,
  hospital_id uuid NOT NULL REFERENCES hospitals(id),
  created_at timestamp DEFAULT now() NOT NULL,
  updated_at timestamp DEFAULT now() NOT NULL
);
CREATE TABLE case_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id varchar(50),
  case_date date NOT NULL,
  pgy_year integer NOT NULL,
  rotation varchar(100) NOT NULL,
  role varchar(2) NOT NULL,
  site varchar(255) NOT NULL,
  attending varchar(255) NOT NULL,
  patient_type varchar(20) NOT NULL,
  defined_category varchar(100),
  procedure_cpt varchar(500),
  operative_autonomy varchar(30),
  involved_trauma boolean DEFAULT false,
  comments text,
  source varchar(20) DEFAULT 'manual' NOT NULL,
  is_complete boolean DEFAULT true,
  user_id uuid NOT NULL REFERENCES users(id),
  hospital_id uuid NOT NULL REFERENCES hospitals(id),
  created_at timestamp DEFAULT now() NOT NULL
);
CREATE TABLE attending_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_log_id uuid NOT NULL REFERENCES case_logs(id),
  autonomy_level integer NOT NULL,
  case_complexity integer NOT NULL,
  teaching_value integer NOT NULL,
  comments text,
  submitted_by uuid NOT NULL REFERENCES users(id),
  created_at timestamp DEFAULT now() NOT NULL,
  UNIQUE(case_log_id)
);
CREATE TABLE bedside_procedures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  procedure_type varchar(100) NOT NULL,
  site_laterality varchar(10),
  ultrasound_guided boolean DEFAULT false,
  supervision varchar(20) NOT NULL,
  complications varchar(10) DEFAULT 'none' NOT NULL,
  procedure_date date NOT NULL,
  attending varchar(255),
  rotation varchar(100),
  comments text,
  user_id uuid NOT NULL REFERENCES users(id),
  hospital_id uuid NOT NULL REFERENCES hospitals(id),
  created_at timestamp DEFAULT now() NOT NULL
);
CREATE TABLE epa_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_log_id uuid NOT NULL REFERENCES case_logs(id),
  attending_email varchar(255) NOT NULL,
  attending_name varchar(255) NOT NULL,
  magic_token varchar(255) UNIQUE NOT NULL,
  status varchar(20) DEFAULT 'pending' NOT NULL,
  sent_at timestamp,
  completed_at timestamp,
  expires_at timestamp NOT NULL,
  hospital_id uuid NOT NULL REFERENCES hospitals(id),
  created_at timestamp DEFAULT now() NOT NULL
);
CREATE TABLE epa_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  epa_request_id uuid NOT NULL REFERENCES epa_requests(id),
  case_log_id uuid NOT NULL REFERENCES case_logs(id),
  preop_score integer,
  intraop_score integer,
  postop_score integer,
  confirmed_autonomy varchar(30),
  comments text,
  submitted_by uuid NOT NULL REFERENCES users(id),
  hospital_id uuid NOT NULL REFERENCES hospitals(id),
  created_at timestamp DEFAULT now() NOT NULL
);
CREATE TABLE guideline_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guideline_id uuid NOT NULL REFERENCES guidelines(id),
  version_number integer NOT NULL,
  content_snapshot text,
  pdf_url text,
  change_summary text,
  authored_by uuid NOT NULL REFERENCES users(id),
  created_at timestamp DEFAULT now() NOT NULL,
  UNIQUE(guideline_id, version_number)
);
CREATE TABLE rotations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  rotation_name varchar(100) NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  hospital_id uuid NOT NULL REFERENCES hospitals(id),
  created_at timestamp DEFAULT now() NOT NULL,
  UNIQUE(user_id, start_date)
);
CREATE TABLE fellowship_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  fellowship_name varchar(100) NOT NULL,
  target_apply_date date,
  hospital_id uuid NOT NULL REFERENCES hospitals(id),
  created_at timestamp DEFAULT now() NOT NULL,
  UNIQUE(user_id, fellowship_name)
);
CREATE TABLE publications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  orcid_work_id varchar(100),
  pmid varchar(20),
  title text NOT NULL,
  journal varchar(255),
  publication_date date,
  is_first_author boolean DEFAULT false,
  citation_count integer DEFAULT 0,
  impact_factor real,
  doi varchar(255),
  hospital_id uuid NOT NULL REFERENCES hospitals(id),
  synced_at timestamp DEFAULT now() NOT NULL,
  created_at timestamp DEFAULT now() NOT NULL
);
CREATE TABLE wellness_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  checkin_date date NOT NULL,
  sleep_hours real,
  mood_score integer,
  stress_score integer,
  exercise_minutes integer,
  phq9_score integer,
  gad7_score integer,
  epworth_score integer,
  phq9_item9_flagged boolean DEFAULT false,
  hospital_id uuid NOT NULL REFERENCES hospitals(id),
  created_at timestamp DEFAULT now() NOT NULL,
  UNIQUE(user_id, checkin_date)
);
CREATE TABLE on_call_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_name varchar(255) NOT NULL,
  provider_email varchar(255),
  provider_phone varchar(50),
  provider_pager varchar(50),
  service varchar(100) NOT NULL,
  shift_start timestamp NOT NULL,
  shift_end timestamp NOT NULL,
  qgenda_task_id varchar(100),
  hospital_id uuid NOT NULL REFERENCES hospitals(id),
  synced_at timestamp DEFAULT now() NOT NULL
);
CREATE TABLE conference_deadlines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conference_name varchar(255) NOT NULL,
  society varchar(100) NOT NULL,
  fellowship_target varchar(100),
  deadline_date date,
  submission_url text,
  typical_month varchar(20),
  last_scraped_at timestamp,
  is_community_corrected boolean DEFAULT false,
  created_at timestamp DEFAULT now() NOT NULL
);
CREATE TABLE podcast_episodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source varchar(50) NOT NULL,
  title text NOT NULL,
  description text,
  audio_url text,
  published_at timestamp,
  specialty_tags text[],
  duration_seconds integer,
  external_id varchar(255),
  synced_at timestamp DEFAULT now() NOT NULL
);
CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id),
  tenant_id uuid NOT NULL REFERENCES hospitals(id),
  action varchar(50) NOT NULL,
  resource_type varchar(50),
  resource_id uuid,
  metadata jsonb,
  ip_address varchar(45),
  created_at timestamp DEFAULT now() NOT NULL
);
