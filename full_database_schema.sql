CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE public.profiles (
  id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'patient' CHECK (role IN ('patient','doctor','admin')),
  full_name text,
  email text,
  avatar_url text,
  phone text,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT profiles_pkey PRIMARY KEY (id)
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Create profile entry when a new user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url, role)
  values (
    new.id, 
    new.raw_user_meta_data->>'full_name', 
    new.raw_user_meta_data->>'avatar_url',
    COALESCE(new.raw_user_meta_data->>'role', 'patient')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
CREATE TABLE public.folders (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  parent_id uuid REFERENCES public.folders(id) ON DELETE CASCADE,
  folder_type text CHECK (folder_type IN
    ('specialization','clinic','reports','prescriptions')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.folders ENABLE ROW LEVEL SECURITY;
CREATE POLICY folders_own ON public.folders
  FOR ALL USING (auth.uid() = user_id);
CREATE TABLE public.prescriptions (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  folder_id uuid REFERENCES public.folders(id),
  file_url text NOT NULL,
  detected_specialization text,
  clinic_name text,
  prescription_date date,
  doctor_name text,
  diagnosis text,
  summary text,
  medicines jsonb,
  ai_processed boolean DEFAULT false,
  ai_confidence numeric,
  is_live boolean DEFAULT false,
  consultation_id uuid,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY prescriptions_own ON public.prescriptions
  FOR ALL USING (auth.uid() = user_id);
CREATE TABLE public.lab_reports (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  folder_id uuid REFERENCES public.folders(id),
  file_url text NOT NULL,
  test_name text,
  lab_name text,
  report_date date,
  result_summary text,
  biomarkers jsonb,
  is_critical boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.lab_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY lab_reports_own ON public.lab_reports
  FOR ALL USING (auth.uid() = user_id);
CREATE TABLE public.doctor_profiles (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  doctor_code text UNIQUE,
  full_name text NOT NULL,
  specialization text,
  clinic_name text,
  consultation_fee integer,
  bio text,
  avg_rating numeric(3,2) DEFAULT 0,
  total_reviews integer DEFAULT 0,
  is_available_now boolean DEFAULT false,
  verification_status text DEFAULT 'pending'
    CHECK (verification_status IN ('pending','verified','rejected')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.doctor_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY doctor_profiles_public_read ON public.doctor_profiles
  FOR SELECT USING (verification_status = 'verified');
CREATE POLICY doctor_profiles_own ON public.doctor_profiles
  FOR ALL USING (auth.uid() = user_id);
CREATE TABLE public.appointments (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  doctor_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  appointment_date date NOT NULL,
  time_slot text NOT NULL,
  mode text CHECK (mode IN ('online','offline')),
  status text DEFAULT 'booked'
    CHECK (status IN ('booked','confirmed','completed','cancelled','no_show')),
  reason text,
  meeting_link text,
  created_at timestamptz DEFAULT now(),
  UNIQUE (doctor_id, appointment_date, time_slot)
);

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
CREATE POLICY appointments_parties ON public.appointments
  FOR ALL USING (auth.uid() = patient_id OR auth.uid() = doctor_id);
-- Insert buckets
INSERT INTO storage.buckets (id, name, public)
VALUES ('prescriptions', 'prescriptions', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('lab-reports', 'lab-reports', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: users can upload to their own folder
CREATE POLICY "Users upload own files prescriptions"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'prescriptions'
    AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users read own files prescriptions"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'prescriptions'
    AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users upload own files lab reports"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'lab-reports'
    AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users read own files lab reports"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'lab-reports'
    AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE TABLE public.health_vitals (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  patient_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  recorded_at timestamptz DEFAULT now(),
  blood_pressure_systolic integer,
  blood_pressure_diastolic integer,
  heart_rate integer,
  blood_glucose numeric(6,2),
  spo2 integer,
  temperature_c numeric(4,2),
  weight_kg numeric(5,2),
  notes text
);

ALTER TABLE public.health_vitals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own vitals"
  ON public.health_vitals FOR ALL
  USING (auth.uid() = patient_id);

CREATE POLICY "Doctors can read patient vitals with access"
  ON public.health_vitals FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.doctor_prescription_access dpa
      JOIN public.prescriptions p ON dpa.prescription_id = p.id
      WHERE p.user_id = health_vitals.patient_id
        AND dpa.doctor_id = auth.uid()
        AND dpa.status = 'approved'
    )
  );
CREATE TABLE public.health_summaries (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  patient_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  summary_json jsonb NOT NULL,
  generated_at timestamptz DEFAULT now(),
  CONSTRAINT health_summaries_patient_id_key UNIQUE (patient_id)
);

ALTER TABLE public.health_summaries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own health summary"
  ON public.health_summaries FOR SELECT
  USING (auth.uid() = patient_id);

CREATE POLICY "Doctors can read patient health summary with access"
  ON public.health_summaries FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.doctor_prescription_access dpa
      JOIN public.prescriptions p ON dpa.prescription_id = p.id
      WHERE p.user_id = health_summaries.patient_id
        AND dpa.doctor_id = auth.uid()
        AND dpa.status = 'approved'
    )
  );
-- OPD Session tracking
CREATE TABLE public.opd_sessions (
    id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
    doctor_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    clinic_name text,
    status text DEFAULT 'active' CHECK (status IN ('active', 'ended')),
    started_at timestamptz DEFAULT now(),
    ended_at timestamptz,
    created_at timestamptz DEFAULT now()
);

-- OPD Queue management
CREATE TABLE public.opd_queue (
    id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
    session_id uuid REFERENCES public.opd_sessions(id) ON DELETE CASCADE NOT NULL,
    patient_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    status text DEFAULT 'waiting' CHECK (status IN ('waiting', 'calling', 'consulting', 'completed', 'skipped')),
    position integer NOT NULL,
    check_in_time timestamptz DEFAULT now(),
    UNIQUE (session_id, patient_id)
);

-- Live consultation data (transient drafts)
CREATE TABLE public.opd_live_consultations (
    id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
    session_id uuid REFERENCES public.opd_sessions(id) ON DELETE CASCADE NOT NULL,
    patient_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    data jsonb DEFAULT '{}'::jsonb,
    updated_at timestamptz DEFAULT now(),
    UNIQUE (session_id, patient_id)
);

-- RLS Policies
ALTER TABLE public.opd_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opd_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opd_live_consultations ENABLE ROW LEVEL SECURITY;

CREATE POLICY opd_sessions_doctor ON public.opd_sessions
    FOR ALL USING (auth.uid() = doctor_id);

CREATE POLICY opd_queue_view ON public.opd_queue
    FOR SELECT USING (
        auth.uid() = patient_id OR 
        EXISTS (SELECT 1 FROM public.opd_sessions WHERE id = session_id AND doctor_id = auth.uid())
    );

CREATE POLICY opd_queue_doctor ON public.opd_queue
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.opd_sessions WHERE id = session_id AND doctor_id = auth.uid())
    );

CREATE POLICY opd_live_consultations_view ON public.opd_live_consultations
    FOR SELECT USING (
        auth.uid() = patient_id OR 
        EXISTS (SELECT 1 FROM public.opd_sessions WHERE id = session_id AND doctor_id = auth.uid())
    );

CREATE POLICY opd_live_consultations_all ON public.opd_live_consultations
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.opd_sessions WHERE id = session_id AND doctor_id = auth.uid())
    );

-- Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.opd_queue;
ALTER PUBLICATION supabase_realtime ADD TABLE public.opd_live_consultations;
-- Medicines library for searchable prescription dropdowns
CREATE TABLE public.medicines (
    id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
    name text NOT NULL UNIQUE,
    category text,
    description text,
    created_at timestamptz DEFAULT now()
);

-- RLS Policies
ALTER TABLE public.medicines ENABLE ROW LEVEL SECURITY;
CREATE POLICY medicines_view_all ON public.medicines FOR SELECT USING (true);

-- Enable Realtime for medicine library
ALTER PUBLICATION supabase_realtime ADD TABLE public.medicines;

-- Seed data for common medicines to test the search functionality
INSERT INTO public.medicines (name, category, description) VALUES
('Amoxicillin', 'Antibiotic', 'Treats bacterial infections'),
('Azithromycin', 'Antibiotic', 'Treats various bacterial infections'),
('Paracetamol', 'Analgesic', 'Pain relief and fever reducer'),
('Ibuprofen', 'NSAID', 'Anti-inflammatory and pain relief'),
('Metformin', 'Antidiabetic', 'Treats type 2 diabetes'),
('Amlodipine', 'Antihypertensive', 'Treats high blood pressure'),
('Atorvastatin', 'Statin', 'Lowers cholesterol'),
('Omeprazole', 'Antacid', 'Treats acid reflux and ulcers'),
('Cetirizine', 'Antihistamine', 'Treats allergy symptoms'),
('Salbutamol', 'Bronchodilator', 'Treats asthma and COPD');
-- 012_create_notifications.sql
-- Table for system-wide user notifications
CREATE TABLE public.notifications (
    id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    title text NOT NULL,
    message text,
    type text DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error', 'appointment', 'prescription', 'access_request')),
    is_read boolean DEFAULT false,
    action_url text, -- Link to specific page related to notification
    created_at timestamptz DEFAULT now()
);

-- RLS Policies
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY notifications_own_access ON public.notifications
    FOR ALL USING (auth.uid() = user_id);

-- Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
-- 013_create_reviews_and_reminders.sql

-- Doctor reviews system
CREATE TABLE public.reviews (
    id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
    doctor_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    patient_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    appointment_id uuid REFERENCES public.appointments(id) ON DELETE SET NULL,
    rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment text,
    created_at timestamptz DEFAULT now(),
    UNIQUE(patient_id, appointment_id) -- One review per appointment
);

-- Medication reminders for patients
CREATE TABLE public.medication_reminders (
    id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    medicine_name text NOT NULL,
    dosage text,
    frequency text, -- e.g., 'Daily', 'Weekly'
    scheduled_time time NOT NULL, -- Format HH:MM
    is_active boolean DEFAULT true,
    last_triggered_at timestamptz,
    created_at timestamptz DEFAULT now()
);

-- RLS Policies
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medication_reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY reviews_read_all ON public.reviews FOR SELECT USING (true);
CREATE POLICY reviews_own_create ON public.reviews FOR INSERT WITH CHECK (auth.uid() = patient_id);

CREATE POLICY mr_own_access ON public.medication_reminders FOR ALL USING (auth.uid() = user_id);

-- Trigger to update doctor average rating
CREATE OR REPLACE FUNCTION update_doctor_avg_rating() 
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.doctor_profiles
    SET 
        avg_rating = (SELECT AVG(rating)::numeric(3,2) FROM public.reviews WHERE doctor_id = NEW.doctor_id),
        total_reviews = (SELECT COUNT(*) FROM public.reviews WHERE doctor_id = NEW.doctor_id)
    WHERE user_id = NEW.doctor_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_update_rating
AFTER INSERT OR UPDATE OR DELETE ON public.reviews
FOR EACH ROW EXECUTE FUNCTION update_doctor_avg_rating();
-- 014_create_audit_logs.sql
-- Security logging for clinical data access

CREATE TABLE public.audit_logs (
    id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
    actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL, -- Who did the action
    patient_id uuid REFERENCES auth.users(id) ON DELETE CASCADE, -- Whose data was accessed
    action text NOT NULL, -- e.g., 'VIEW_PRESCRIPTION', 'VIEW_LAB_REPORT'
    resource_type text NOT NULL, -- e.g., 'prescription', 'health_vitals'
    resource_id uuid, -- ID of the specific record
    metadata jsonb DEFAULT '{}'::jsonb, -- Additional context (IP, User Agent, etc.)
    created_at timestamptz DEFAULT now()
);

-- RLS Policies - Only admins and the patient can see their own audit logs
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY audit_logs_own_read ON public.audit_logs
    FOR SELECT USING (auth.uid() = patient_id);

-- Only system/service-role can insert, or we create a secure server action
-- For now, allow authenticated insert if they are the actor
CREATE POLICY audit_logs_insert ON public.audit_logs
    FOR INSERT WITH CHECK (auth.uid() = actor_id);
-- 015_performance_indexes.sql
-- Optimizing clinical data queries for scale

-- 1. Patient Profiles & Doctor Profiles
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_doctor_profiles_user_id ON public.doctor_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_doctor_profiles_verification ON public.doctor_profiles(verification_status);

-- 2. Records & Clinical Data
CREATE INDEX IF NOT EXISTS idx_prescriptions_user_id ON public.prescriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor_id ON public.prescriptions(doctor_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_date ON public.prescriptions(prescription_date DESC);

CREATE INDEX IF NOT EXISTS idx_lab_reports_user_id ON public.lab_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_lab_reports_date ON public.lab_reports(report_date DESC);

CREATE INDEX IF NOT EXISTS idx_health_vitals_patient_id ON public.health_vitals(patient_id);
CREATE INDEX IF NOT EXISTS idx_health_vitals_recorded_at ON public.health_vitals(recorded_at DESC);

-- 3. Appointments & Queue
CREATE INDEX IF NOT EXISTS idx_appointments_patient_id ON public.appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor_id ON public.appointments(doctor_id);
CREATE INDEX IF NOT EXISTS idx_appointments_status_date ON public.appointments(status, appointment_date DESC);

CREATE INDEX IF NOT EXISTS idx_opd_queue_patient_id ON public.opd_queue(patient_id);
CREATE INDEX IF NOT EXISTS idx_opd_queue_status ON public.opd_queue(status);

-- 4. Access Control & Notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user_id_read ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_access_requested_at ON public.doctor_prescription_access(requested_at DESC);

-- 5. Audit logs for compliance (usually filtered by patient or date)
CREATE INDEX IF NOT EXISTS idx_audit_logs_patient_id ON public.audit_logs(patient_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
-- 016_hierarchical_folders.sql
-- Implements automated folder organization for medical records

-- 1. HIERARCHY ENFORCEMENT & PERFORMANCE INDEXES
-- Unique index for root folders (Specializations)
CREATE UNIQUE INDEX IF NOT EXISTS idx_folders_unique_root 
ON public.folders (user_id, name) 
WHERE (parent_id IS NULL);

-- Unique index for child folders (Clinics & Type folders)
CREATE UNIQUE INDEX IF NOT EXISTS idx_folders_unique_child 
ON public.folders (user_id, name, parent_id) 
WHERE (parent_id IS NOT NULL);

-- Performance indexes for lookup speed
CREATE INDEX IF NOT EXISTS idx_folders_hierarchy_lookup ON public.folders (user_id, name, parent_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_folder_link ON public.prescriptions (user_id, folder_id);
CREATE INDEX IF NOT EXISTS idx_lab_reports_folder_link ON public.lab_reports (user_id, folder_id);

-- 2. AUTOMATIC FOLDER CREATION LOGIC
CREATE OR REPLACE FUNCTION public.fn_get_or_create_medical_folder(
    p_user_id UUID,
    p_specialization TEXT,
    p_clinic_name TEXT,
    p_type TEXT -- 'prescriptions' or 'reports'
) RETURNS UUID AS $$
DECLARE
    v_spec_id UUID;
    v_clinic_id UUID;
    v_leaf_id UUID;
    v_spec_name TEXT := COALESCE(NULLIF(TRIM(p_specialization), ''), 'General');
    v_clinic_name TEXT := COALESCE(NULLIF(TRIM(p_clinic_name), ''), 'Unknown Clinic');
BEGIN
    -- Level 1: Specialization (Root)
    INSERT INTO public.folders (user_id, name, parent_id, folder_type)
    VALUES (p_user_id, v_spec_name, NULL, 'specialization')
    ON CONFLICT (user_id, name) WHERE parent_id IS NULL 
    DO UPDATE SET name = EXCLUDED.name -- Identity update to return ID
    RETURNING id INTO v_spec_id;

    -- Level 2: Clinic (Child of Specialization)
    INSERT INTO public.folders (user_id, name, parent_id, folder_type)
    VALUES (p_user_id, v_clinic_name, v_spec_id, 'clinic')
    ON CONFLICT (user_id, name, parent_id) WHERE parent_id IS NOT NULL
    DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_clinic_id;

    -- Level 3: Type Folder (Child of Clinic)
    INSERT INTO public.folders (user_id, name, parent_id, folder_type)
    VALUES (p_user_id, p_type, v_clinic_id, p_type)
    ON CONFLICT (user_id, name, parent_id) WHERE parent_id IS NOT NULL
    DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_leaf_id;

    RETURN v_leaf_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. TRIGGER DEFINITIONS
-- Trigger function for Prescriptions
CREATE OR REPLACE FUNCTION public.tr_handle_prescription_folders()
RETURNS TRIGGER AS $$
BEGIN
    NEW.folder_id := public.fn_get_or_create_medical_folder(
        NEW.user_id,
        NEW.detected_specialization,
        NEW.clinic_name,
        'prescriptions'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger function for Lab Reports
CREATE OR REPLACE FUNCTION public.tr_handle_lab_report_folders()
RETURNS TRIGGER AS $$
BEGIN
    NEW.folder_id := public.fn_get_or_create_medical_folder(
        NEW.user_id,
        NULL, -- Lab reports don't always have a clear spec, defaults to 'General'
        NEW.lab_name,
        'reports'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Bind triggers
DROP TRIGGER IF EXISTS tr_auto_folder_prescriptions ON public.prescriptions;
CREATE TRIGGER tr_auto_folder_prescriptions
    BEFORE INSERT ON public.prescriptions
    FOR EACH ROW EXECUTE FUNCTION public.tr_handle_prescription_folders();

DROP TRIGGER IF EXISTS tr_auto_folder_lab_reports ON public.lab_reports;
CREATE TRIGGER tr_auto_folder_lab_reports
    BEFORE INSERT ON public.lab_reports
    FOR EACH ROW EXECUTE FUNCTION public.tr_handle_lab_report_folders();
