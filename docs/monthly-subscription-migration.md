# Monthly subscription migration (review only)

This document describes how to move DASI from historical one-time access to monthly subscriptions **without deleting students, enrolments, or payment history**.

## Policy

- New checkouts use `pricingModel: monthly` and `monthlyPriceKes` set by Super Admin.
- If `monthlyPriceKes` is missing or zero, checkout is rejected. No default KSh amount is stored by the application.
- Existing `billingType: one_time` subscriptions that are already `active` keep access. They are **not** given an invented start or expiry date and are **not** marked expired.
- Verifying a **new** payment does not overwrite an active one-time subscription for that course.
- Do not run a destructive migration. The report script below is read-only.

## Read-only report

From `backend/`, with `MONGODB_URI` pointing at `dasi_lms` (never a Mubarak database):

```bash
npx tsx src/scripts/reportLegacyOneTimeAccess.ts
```

The script prints students and courses that still have active one-time access and need a Super Admin decision (keep access, or ask the student to start a monthly subscription). It does not update or delete records.

## Super Admin decision (manual)

For each flagged enrolment, Super Admin should record a decision outside this script:

1. Keep historical access until an agreed cut-over, or
2. Ask the student to pay the configured monthly price for the next period.

Only after that decision should any record be edited in the Super Admin tools.
