-- FreeSurf Invoices — Drop unused recurring_invoice_templates table
-- =====================================================================
-- The `recurring_invoice_templates` table is not read or written anywhere:
-- no UI, no API route, no cron job, no scheduled function references it. It
-- was scaffolded for a planned recurring-invoice generator that was never
-- built. Removing it keeps the schema honest.
--
-- Shared database across products → filename is prefixed with the product
-- ("invoices-") and suffixed with the date applied (2026-12-01).
--
-- Safe to re-run: IF EXISTS. CASCADE removes the table's own trigger and RLS
-- policy (and the updated_at trigger defined in setup.sql). Nothing references
-- this table via FK, so no other table is affected.
--
-- Apply in the Supabase SQL editor (or your migration runner).

drop table if exists public.recurring_invoice_templates cascade;
