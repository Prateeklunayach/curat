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
