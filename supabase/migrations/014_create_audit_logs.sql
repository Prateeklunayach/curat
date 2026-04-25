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
