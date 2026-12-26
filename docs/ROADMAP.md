# freesurf invoices — Development Roadmap

## Next versions (planned 2026-12-25)

### 1.1: age range, no tracking prompt
What each age group can do: [AGE_GROUPS.md](AGE_GROUPS.md).
- [x] Ask Apple / Google for the user's age range with `expo-age-range`, on first launch. No age question of our own.
- [x] Keep the answer on the device only (works without an account). Never send it to Sentry, ads or analytics.
- [x] Keep working normally when there's no answer (old phone, declined, error).
- [x] Under 13: the invoice maker works, but no account or newsletter sign-up. Under 18: no newsletter sign-up.
- [x] iOS: age range entitlement in `app.json`.
- [x] One newsletter page (FeedFree Digest and FreeSurf updates) after the language page, no account needed. Terms page removed.
- [ ] Android: request Play Age Signals access in Play Console.
- [x] Remove the tracking (ATT) prompt and its text in `app.json`.
- [x] Remove the AdMob package until 1.2.
- [ ] Update the privacy policy, App Store "App Privacy" and Google Play "Data safety".
- [ ] Write review notes: what changed, how to use the app without an account, a test login.
- [ ] Test on Android and in TestFlight before submitting. The iPhone update waits for this version.

### 1.2: ads
- [ ] One banner, non-personalized, never full screen. Not on the PDF or during sign-in.
- [ ] Real AdMob app and ad unit IDs, separate for iOS and Android (today: test ad units, one shared app ID).
- [ ] Decide what under-18s see, and whether EU/UK users need a consent message.
- [ ] Store listing website set to `free.surf`, and `app-ads.txt` verified in AdMob.
- [ ] Update both privacy forms again.

### Languages
- [x] App and PDF in English, Spanish, Portuguese, French, German and Italian (1.1). First launch asks, with the phone's language already picked; later it's in the menu. The invoice can be in a different language from the app.
- [ ] Translate the web tool at `free.surf/invoices`, then change the "in English for now" note on the landing pages.
- [ ] Add the currencies those languages need (BRL, MXN and others), in the app and on the web together.
- [ ] Before publishing a translated store listing, check its title, subtitle and keywords for other companies' brand names.
- [ ] More languages in the app when their landing pages are published.

### Website: translated landing pages
- [x] Pages at `free.surf/<language>/invoices`, built in `freesurf-hire` like the Post ones.
- [x] First 5: Spanish, Portuguese, French, German, Italian.
- [ ] 5 more once those are indexed.
- [x] Say on each page that the app itself is in English.

---

# Consider
[ ] remove/ consolidate tables that don't have invoices in front of them
[ ] Estimate making
[ ] Payment processing

---

## Near-term (next to build)

### Invoice number management
- Allow custom prefix (INV-, #, blank, etc.)
- Warn if a duplicate number is about to be saved (today it replaces the earlier invoice)

---

## Medium-term

### Client address book
Save client details (name, email, address) so repeat clients can be selected from a dropdown instead of re-typed each time. Already partially modeled in the `invoice_clients` Supabase table.

### Invoice status management
From the Previous Invoices page: mark an invoice as Paid, Overdue, or Void without reopening it in the editor.

### Email delivery
Send the invoice PDF directly to the client's email from within the app. Likely via Resend or Postmark. Optional — the PDF download path stays available regardless.

### Invoice templates / themes
Light customization: accent color, font choice, layout variant. Already has an `accent_color` column in `invoice_business_profiles`.

---

## Potential / exploratory

### Online payment via Stripe

Allow users to attach a Stripe-hosted payment link to their invoice, so clients can pay by card without the freelancer needing to set up a full payment processor themselves.

**How other invoice apps handle this:**
- FreshBooks, Wave, Bonsai, Invoice Ninja, AND.CO — all route card payments through Stripe Connect under the hood
- Square invoices use Square's own card rails (they started as hardware)
- Most SaaS invoicing tools use Stripe because it handles card vaulting, PCI compliance, and payouts without the vendor needing to touch card data

**How this could work for cnxt:**
1. User connects their Stripe account via Stripe Connect (OAuth flow, one-time setup)
2. When generating an invoice, they optionally create a Stripe Payment Link tied to the invoice total
3. The payment link URL is embedded in the PDF footer and/or copied to clipboard
4. Client opens the link → enters card details on Stripe's hosted page → funds go to the user's Stripe account
5. cnxt never touches card data — Stripe handles all PCI scope

**What this is not:**
- Not a payment processor built into cnxt
- Not mandatory — users who don't connect Stripe see no change
- Not a Stripe reseller arrangement — each user connects their own Stripe account

**Considerations before building:**
- Stripe Connect requires a platform application approval from Stripe
- Platform fees (if any) need a decision — cnxt could take 0% and just pass through, or take a small cut
- Would require a backend component (a Cloudflare Worker) to create payment links server-side using the Stripe secret key — cannot be done from the browser
- Out of scope for MVP; revisit once the core product is stable

---

### Shareable invoice links

Instead of (or alongside) sharing a PDF, let users send a URL that opens the invoice in any browser — no app, no download required. Option B below is the recommended path given the existing infrastructure.

**Option B — Cloudflare Worker route (recommended)**

The stack already includes a Cloudflare Worker (`cnxt-to-links`) and all invoice data lives in Supabase. A new route like `/i/:id` would:

1. Add a `public` boolean column to the `invoices` Supabase table (default `false`). Only invoices the user explicitly shares are accessible.
2. Add a `/i/:id` route in the Worker that queries Supabase (using the service role key stored as a Worker secret) for the invoice row, client, line items, and logo URL.
3. Render the same HTML template already used by the mobile app's `buildInvoiceHtml()` — consistent layout, no extra design work.
4. Return the HTML directly from the Worker so `cnxt.to/i/abc123` opens a live, branded invoice page.
5. In the mobile app, after saving the invoice record, set `public = true` and build the share URL from the UUID. Surface a "Copy link" / "Share link" button alongside the existing Download PDF button.
6. **PDF from the link page** — the recipient's browser view includes a "Download PDF" button that calls `window.print()` (or a `/i/:id/pdf` Worker route using a headless renderer) so the recipient can get a PDF without needing the app at all.

**Why this is relatively straightforward:**
- The Worker infrastructure already exists
- The HTML template is already written and tested
- Supabase already stores all the data needed to reconstruct the invoice
- No new auth or payment scope required

**What it is not:**
- Not a payment flow — the link is read-only for the recipient
- Not mandatory — the PDF download path stays unchanged for users who prefer it

---

## Out of scope (intentionally)

- Recurring invoice automation (complex, better suited to dedicated billing tools)
- Multi-user / team access
- Accounting integrations (QuickBooks, Xero)
- Time tracking

---

## Done

- Auto-save drafts
- "New invoice" button that keeps the business details
- Next invoice number filled in automatically
- iOS and Android apps (React Native / Expo)

---

*Last updated: 2026-12-25*
