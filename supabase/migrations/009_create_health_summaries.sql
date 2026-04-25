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
