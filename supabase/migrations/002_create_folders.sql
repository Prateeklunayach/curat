CREATE TABLE public.folders (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  parent_id uuid REFERENCES public.folders(id) ON DELETE CASCADE,
  folder_type text CHECK (folder_type IN
    ('specialization','clinic','reports','prescriptions')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.folders ENABLE ROW LEVEL SECURITY;
CREATE POLICY folders_own ON public.folders
  FOR ALL USING (auth.uid() = user_id);
