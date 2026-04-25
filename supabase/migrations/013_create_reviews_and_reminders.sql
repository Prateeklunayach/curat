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
