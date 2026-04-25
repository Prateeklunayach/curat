CREATE TABLE public.lab_reports (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  folder_id uuid REFERENCES public.folders(id),
  file_url text NOT NULL,
  test_name text,
  lab_name text,
  report_date date,
  result_summary text,
  biomarkers jsonb,
  is_critical boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.lab_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY lab_reports_own ON public.lab_reports
  FOR ALL USING (auth.uid() = user_id);
