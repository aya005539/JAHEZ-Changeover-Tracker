---
name: SMED diagnostic and role rules
description: Four active phases, variance policy, management actions, and protected archive.
---
Active runs use exactly four phases: Preparation, Removal & Demounting, Installation, Trials & Setup. Waiting for parts belongs under unplanned delays, not a fifth phase. Preserve legacy archive snapshots and migrated waiting time.

**Why:** The user explicitly replaced the earlier five-stage workflow with the full four-phase structure.

**How to apply:** Do not reintroduce stage addition/deletion as active configuration. Preserve phase identity when editing names.

Workers must retain Analytics Overview and report downloads but cannot access the archive. Managers can edit management corrective actions, including for archived reports; timing snapshots remain unchanged.

**Why:** The user requires operator visibility and manager-only archive/control, not merely hidden buttons.

**How to apply:** Enforce roles on the server as well as the UI. Demo credentials remain intentional; server-signed sessions do not make those public credentials suitable for private production use.

Variance analysis treats ≤5 minutes OR <5% of total as normal before applying gain/critical thresholds. Choose the upper ends of the user's ranges: gains >10% OR >5 minutes faster; critical >20% OR >30 minutes slower.

**Why:** Explicit thresholds are needed for reproducibility; minor fluctuations must take precedence. Both reference datasets remain illustrative.

**How to apply:** Compare like phases, exclude incidents and unplanned delays from net phase variance, never treat missing logs as zero. Recurrence must come from logged reasons/event counts, not invented equipment-level root causes.
