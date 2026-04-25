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
