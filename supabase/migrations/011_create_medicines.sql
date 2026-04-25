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
