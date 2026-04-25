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
