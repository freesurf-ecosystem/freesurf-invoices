# Age groups in the Invoices app

From version 1.1 the app asks Apple or Google for the person's age range. We never ask for a
birthday or an age ourselves, and never prompt anyone to change it. The code is in
`mobile/lib/age.ts`.

| | Under 13 | 13 to 17 | 18 and over | No answer |
|---|---|---|---|---|
| Make invoices, PDF, share | Yes | Yes | Yes | Yes |
| Drafts and invoices saved on the phone | Yes | Yes | Yes | Yes |
| Account and cloud saving | No | Yes | Yes | Yes |
| Newsletter page | Hidden | Hidden | Shown | Shown |
| Crash reports (Sentry) | Off | On | On | On |
| Ads (none today) | Never | Decide in 1.2 | Non-personalized | Decide in 1.2 |

- Someone under 13 who is already signed in is signed out and told how to get help.
- 13 to 15 and 16 to 17 are kept apart in the code because privacy rules can differ for them.

## When it asks

- On the first launch, then again after 90 days. If the phone is offline, on the next launch.
- Only on phones set to the US, or when Apple says the rules apply to this person.
- No answer means an older phone, someone who declined, or a store that doesn't know. The app then
  works as normal.

## What happens to the answer

It is saved on the phone only. It must never go to our servers, Sentry, ads or analytics. Google's
terms ban using it for advertising, marketing, profiling or analytics.

## Testing on Android

Google only answers for apps installed from Google Play, so dev builds use a test age. Set
`EXPO_PUBLIC_TEST_AGE` to `0`, `13`, `16` or `18` before starting the dev server. Without it, dev
builds behave as "no answer". Release builds ignore it.
