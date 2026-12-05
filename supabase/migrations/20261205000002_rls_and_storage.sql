-- PEYMANO Row Level Security (RLS) & Storage Configuration
-- Migration: 20261205000002_rls_and_storage.sql

-- Enable RLS on all operational tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.identity_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_template_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper functions for role checks
CREATE OR REPLACE FUNCTION public.is_admin(user_uid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.admin_roles
        WHERE user_id = user_uid
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_reviewer(user_uid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.admin_roles
        WHERE user_id = user_uid AND role IN ('reviewer', 'super_admin')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 1. Profiles Policies
CREATE POLICY "Users can read own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id OR public.is_admin(auth.uid()));

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- 2. Identity Profiles Policies (Highly sensitive)
CREATE POLICY "Users can read own identity profile"
    ON public.identity_profiles FOR SELECT
    USING (auth.uid() = user_id OR public.is_reviewer(auth.uid()));

CREATE POLICY "Users can insert own identity profile"
    ON public.identity_profiles FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update unverified identity profile"
    ON public.identity_profiles FOR UPDATE
    USING (auth.uid() = user_id AND is_verified = FALSE)
    WITH CHECK (auth.uid() = user_id AND is_verified = FALSE);

-- 3. Verification Requests Policies
CREATE POLICY "Users view own requests, reviewers view all"
    ON public.verification_requests FOR SELECT
    USING (auth.uid() = user_id OR public.is_reviewer(auth.uid()));

CREATE POLICY "Users can create own verification request"
    ON public.verification_requests FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Reviewers can update verification requests"
    ON public.verification_requests FOR UPDATE
    USING (public.is_reviewer(auth.uid()));

-- 4. Verification Documents Policies
CREATE POLICY "Users view own docs, reviewers view assigned"
    ON public.verification_documents FOR SELECT
    USING (auth.uid() = user_id OR public.is_reviewer(auth.uid()));

CREATE POLICY "Users can insert own verification docs"
    ON public.verification_documents FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- 5. Verification Videos Policies
CREATE POLICY "Users view own videos, reviewers view assigned"
    ON public.verification_videos FOR SELECT
    USING (auth.uid() = user_id OR public.is_reviewer(auth.uid()));

CREATE POLICY "Users can insert own verification videos"
    ON public.verification_videos FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- 6. Contracts Policies
CREATE POLICY "Parties and creator can view contract"
    ON public.contracts FOR SELECT
    USING (
        auth.uid() = creator_id
        OR EXISTS (
            SELECT 1 FROM public.contract_parties
            WHERE contract_id = public.contracts.id AND user_id = auth.uid()
        )
        OR public.is_admin(auth.uid())
    );

CREATE POLICY "Creator can insert contract"
    ON public.contracts FOR INSERT
    WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Creator can update draft contract"
    ON public.contracts FOR UPDATE
    USING (
        (auth.uid() = creator_id AND status IN ('draft', 'waiting_for_identity_verification'))
        OR public.is_admin(auth.uid())
    );

-- 7. Contract Parties Policies
CREATE POLICY "Parties view contract party list"
    ON public.contract_parties FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.contracts
            WHERE id = contract_id AND (creator_id = auth.uid() OR public.is_admin(auth.uid()))
        )
        OR user_id = auth.uid()
    );

-- 8. Contract Signatures Policies (Immutable)
CREATE POLICY "Parties view contract signatures"
    ON public.contract_signatures FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.contract_parties
            WHERE contract_id = public.contract_signatures.contract_id AND user_id = auth.uid()
        )
        OR public.is_admin(auth.uid())
    );

CREATE POLICY "Verified party can insert signature"
    ON public.contract_signatures FOR INSERT
    WITH CHECK (auth.uid() = signer_id);

-- 9. Notifications Policies
CREATE POLICY "Users view and manage own notifications"
    ON public.notifications FOR ALL
    USING (auth.uid() = user_id);

-- 10. Contract Templates Policies (Public read, admin write)
CREATE POLICY "Anyone can view active templates"
    ON public.contract_templates FOR SELECT
    USING (is_active = TRUE OR public.is_admin(auth.uid()));

CREATE POLICY "Admins can manage templates"
    ON public.contract_templates FOR ALL
    USING (public.is_admin(auth.uid()));

-- Storage Buckets Configuration
INSERT INTO storage.buckets (id, name, public)
VALUES 
    ('identity-documents', 'identity-documents', false),
    ('verification-videos', 'verification-videos', false),
    ('finalized-contracts', 'finalized-contracts', false)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies for private buckets
CREATE POLICY "Users can upload own identity documents"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'identity-documents' 
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users and Reviewers can access identity documents"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'identity-documents' 
        AND (
            auth.uid()::text = (storage.foldername(name))[1]
            OR public.is_reviewer(auth.uid())
        )
    );

CREATE POLICY "Users can upload own verification videos"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'verification-videos' 
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users and Reviewers can access verification videos"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'verification-videos' 
        AND (
            auth.uid()::text = (storage.foldername(name))[1]
            OR public.is_reviewer(auth.uid())
        )
    );
