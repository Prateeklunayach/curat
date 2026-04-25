-- Insert buckets
INSERT INTO storage.buckets (id, name, public)
VALUES ('prescriptions', 'prescriptions', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('lab-reports', 'lab-reports', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: users can upload to their own folder
CREATE POLICY "Users upload own files prescriptions"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'prescriptions'
    AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users read own files prescriptions"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'prescriptions'
    AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users upload own files lab reports"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'lab-reports'
    AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users read own files lab reports"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'lab-reports'
    AND (storage.foldername(name))[1] = auth.uid()::text);
