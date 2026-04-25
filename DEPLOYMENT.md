# Curator Medical Plus: Production Deployment Guide

Follow these steps to transition the application from development to a production-ready environment.

## 1. Database Deployment (Supabase)
Ensure all migrations are pushed to your production project:
```bash
# Push migrations
supabase db push --project-ref your-production-ref

# Generate types for your app
supabase gen types typescript --project-ref your-production-ref > src/types/supabase.ts
```

### Verified RLS Checklist
- [x] `profiles`: Self-only access.
- [x] `prescriptions`: Self or authorized doctor access.
- [x] `health_vitals`: Self or authorized doctor access.
- [x] `audit_logs`: Insert-only for users, no public read.
- [x] `notifications`: Self-only access.

## 2. Infrastructure Setup (Vercel)
Connect your repository to Vercel and configure the following environment variables:

| Variable | Description |
| :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your production Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your production Anon Key |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin key (Keep secret, Server only) |
| `QWEN_API_KEY` | Your Alibaba Cloud / DashScope key |

## 3. High-Performance Optimizations
The following optimizations have already been implemented in the codebase:
- **Database Indexes**: Indices added for `user_id`, `doctor_id`, and `created_at` in migration `015`.
- **Component Splitting**: `next/dynamic` used for Vitals Charts and OPD Terminal to reduce bundle size.
- **AI Route Protection**: Auth middleware verified for `/api/ai/parse`.

## 4. Testing & QA
Before announcing the launch, run the automated suite:
```bash
# Run unit tests
npm run test

# Run E2E smoke tests
npx playwright test
```

## 5. Monitoring & Maintenance
- **Error Tracking**: It is highly recommended to install Sentry (`npx @sentry/wizard@latest -i nextjs`).
- **Realtime**: Ensure `supabase_realtime` publication includes `notifications` and `opd_queue`.
- **Backups**: Enable daily backups in the Supabase Dashboard.

---
**Curator Medical Plus** | Phase 6: Production Ready 🚀
