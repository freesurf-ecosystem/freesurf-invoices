-- FreeSurf Invoices — Consolidate invoice_drafts INTO invoices
-- =====================================================================
-- Single source of truth for drafts: an `invoices` row with status = 'draft'.
-- The draft editor's JSON state now lives in invoices.payload_json (draft_name
-- is the human label). This removes the separate invoice_drafts table.
--
-- Shared database across products → filename is prefixed with the product
-- ("invoices-") and suffixed with the date applied (2026-12-01).
--
-- No live users yet, so draft rows are not backfilled; they are discarded.
-- Safe-ish to re-run: add column IF NOT EXISTS / drop not null are idempotent;
-- drop table IF EXISTS. (The column adds are guarded; the NOT NULL drops are
-- naturally idempotent.)
--
-- Apply in the Supabase SQL editor (or your migration runner).

-- Draft-only storage (editor JSON + label)
alter table public.invoices add column if not exists draft_name text;
alter table public.invoices add column if not exists payload_json jsonb;

-- A draft can exist before a business profile / invoice number is assigned.
-- Uniqueness on (user_id, invoice_number) still holds: Postgres treats NULLs as
-- distinct, so multiple drafts with no number coexist.
alter table public.invoices alter column business_profile_id drop not null;
alter table public.invoices alter column invoice_number drop not null;

-- Remove the redundant JSON draft table (drops its RLS + trigger with it).
drop table if exists public.invoice_drafts cascade;
