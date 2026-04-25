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
