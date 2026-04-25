-- 016_hierarchical_folders.sql
-- Implements automated folder organization for medical records

-- 1. HIERARCHY ENFORCEMENT & PERFORMANCE INDEXES
-- Unique index for root folders (Specializations)
CREATE UNIQUE INDEX IF NOT EXISTS idx_folders_unique_root 
ON public.folders (user_id, name) 
WHERE (parent_id IS NULL);

-- Unique index for child folders (Clinics & Type folders)
CREATE UNIQUE INDEX IF NOT EXISTS idx_folders_unique_child 
ON public.folders (user_id, name, parent_id) 
WHERE (parent_id IS NOT NULL);

-- Performance indexes for lookup speed
CREATE INDEX IF NOT EXISTS idx_folders_hierarchy_lookup ON public.folders (user_id, name, parent_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_folder_link ON public.prescriptions (user_id, folder_id);
CREATE INDEX IF NOT EXISTS idx_lab_reports_folder_link ON public.lab_reports (user_id, folder_id);

-- 2. AUTOMATIC FOLDER CREATION LOGIC
CREATE OR REPLACE FUNCTION public.fn_get_or_create_medical_folder(
    p_user_id UUID,
    p_specialization TEXT,
    p_clinic_name TEXT,
    p_type TEXT -- 'prescriptions' or 'reports'
) RETURNS UUID AS $$
DECLARE
    v_spec_id UUID;
    v_clinic_id UUID;
    v_leaf_id UUID;
    v_spec_name TEXT := COALESCE(NULLIF(TRIM(p_specialization), ''), 'General');
    v_clinic_name TEXT := COALESCE(NULLIF(TRIM(p_clinic_name), ''), 'Unknown Clinic');
BEGIN
    -- Level 1: Specialization (Root)
    INSERT INTO public.folders (user_id, name, parent_id, folder_type)
    VALUES (p_user_id, v_spec_name, NULL, 'specialization')
    ON CONFLICT (user_id, name) WHERE parent_id IS NULL 
    DO UPDATE SET name = EXCLUDED.name -- Identity update to return ID
    RETURNING id INTO v_spec_id;

    -- Level 2: Clinic (Child of Specialization)
    INSERT INTO public.folders (user_id, name, parent_id, folder_type)
    VALUES (p_user_id, v_clinic_name, v_spec_id, 'clinic')
    ON CONFLICT (user_id, name, parent_id) WHERE parent_id IS NOT NULL
    DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_clinic_id;

    -- Level 3: Type Folder (Child of Clinic)
    INSERT INTO public.folders (user_id, name, parent_id, folder_type)
    VALUES (p_user_id, p_type, v_clinic_id, p_type)
    ON CONFLICT (user_id, name, parent_id) WHERE parent_id IS NOT NULL
    DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_leaf_id;

    RETURN v_leaf_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. TRIGGER DEFINITIONS
-- Trigger function for Prescriptions
CREATE OR REPLACE FUNCTION public.tr_handle_prescription_folders()
RETURNS TRIGGER AS $$
BEGIN
    NEW.folder_id := public.fn_get_or_create_medical_folder(
        NEW.user_id,
        NEW.detected_specialization,
        NEW.clinic_name,
        'prescriptions'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger function for Lab Reports
CREATE OR REPLACE FUNCTION public.tr_handle_lab_report_folders()
RETURNS TRIGGER AS $$
BEGIN
    NEW.folder_id := public.fn_get_or_create_medical_folder(
        NEW.user_id,
        NULL, -- Lab reports don't always have a clear spec, defaults to 'General'
        NEW.lab_name,
        'reports'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Bind triggers
DROP TRIGGER IF EXISTS tr_auto_folder_prescriptions ON public.prescriptions;
CREATE TRIGGER tr_auto_folder_prescriptions
    BEFORE INSERT ON public.prescriptions
    FOR EACH ROW EXECUTE FUNCTION public.tr_handle_prescription_folders();

DROP TRIGGER IF EXISTS tr_auto_folder_lab_reports ON public.lab_reports;
CREATE TRIGGER tr_auto_folder_lab_reports
    BEFORE INSERT ON public.lab_reports
    FOR EACH ROW EXECUTE FUNCTION public.tr_handle_lab_report_folders();
