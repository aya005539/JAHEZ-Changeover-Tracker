---
name: JAHEZ product constraints
description: User-required device framing, bilingual scope, and demo context.
---
JAHEZ is a web application whose entire interactive UI must stay inside a realistic smartphone frame, including on desktop. It is not a native mobile application.

**Why:** The user's brief explicitly requires a mobile-device mockup container for every screen.

**How to apply:** Keep dialogs, navigation, and future screens within that container; printable reports can use a paper layout.

The login screen must be a single fixed view without vertical scrolling. Keep the bold bilingual brand centered and the language toggle physically on the left in either language.

**Why:** The user explicitly requested a balanced header and all login elements visible together inside the phone.

**How to apply:** Size login content and gaps to available frame height, reserve space for validation feedback, and preserve these constraints when adding login content.

All tabs (dashboard, changeover, analytics, configuration) and forms must fit in a single fixed view without vertical scrolling; bottom navigation must remain fully visible.

**Why:** The user explicitly expanded the login's fixed-view requirement to a strict global application rule.

**How to apply:** Compact spacing first, then dynamically fit content to available height. Include dialogs, expanded lists, errors, and both language directions. Keep navigation outside scaled content.

Readiness checklists belong in a full-screen popup, not inline on the dashboard. Changeover stages use Start/Stop and manual minutes correction rather than date/time inputs.

**Why:** The user requested these interactions to avoid squeezed layouts and improve worker readability and timing accuracy.

**How to apply:** Preserve large, bold, high-contrast labels and complete metric units; keep adjustments consistent with report and analytics totals.

The user requests Arabic and English for the whole interface, with instantaneous RTL/LTR changes, and explicitly requests two mock roles rather than production identity management.

**Why:** Bilingual operation and role-based demonstration are critical requirements in the supplied brief.

**How to apply:** Translate added interface and report text, preserve admin-only configuration and override, and do not present demo credentials as secure production authentication.

The brief names JB-17 and JB-16 but supplies no numeric historical results.

**Why:** Invented comparison values must not be represented as verified Jabareen Plast case-study measurements.

**How to apply:** Label sample historical comparisons as illustrative until actual measurements are supplied.

Reports should not restore the removed brand/tagline header or bottom disclaimer paragraphs. Keep illustrative identification beside historical comparisons instead.

**Why:** The user explicitly requested a cleaner report while the supplied historical values remain unverified examples.

**How to apply:** Keep report tables and logs free to paginate; the app's no-scroll constraint applies to the phone interface, not printed paper pages.

Starting a new run must save an immutable database-backed report snapshot before clearing the active run. Preserve original configuration, free-text delays, incidents, timestamps, and totals.

**Why:** The user requested a permanent archive and specifically required historical text and numeric details to survive reset and later configuration edits.

**How to apply:** Block reset on save failure, make retries idempotent, freeze time-dependent totals at archive time, and paginate the archive rather than scroll. The shared archive currently retains intentional demo access, not production authentication.
