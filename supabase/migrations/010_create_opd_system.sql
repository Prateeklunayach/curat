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
