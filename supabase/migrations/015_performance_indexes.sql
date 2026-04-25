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
