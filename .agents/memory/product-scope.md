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

Do not use hardcoded mold codes or illustrative historical timing profiles in charts, diagnoses, or exported reports. Compare recorded phase times only against configured target baselines; incorporate actual operator notes and unplanned delays.

**Why:** The user explicitly removed the earlier dummy mold comparisons.

**How to apply:** Treat unset targets as missing, never zero or a sample default. Aggregate comparable completed phases only. Old archives without targets must not acquire invented references.

Reports should not restore marketing taglines or bottom disclaimer paragraphs. Use a compact JAHEZ/factory identity header.

**Why:** The user explicitly requested cleaner official reports.

**How to apply:** Keep report tables and logs free to paginate; the app's no-scroll constraint applies to the phone interface, not printed paper pages.

Starting a new run must save an immutable database-backed report snapshot before clearing the active run. Preserve original configuration, free-text delays, incidents, timestamps, and totals.

**Why:** The user requested a permanent archive and specifically required historical text and numeric details to survive reset and later configuration edits.

**How to apply:** Block reset on save failure, make retries idempotent, freeze time-dependent totals at archive time, and paginate the archive rather than scroll. The shared archive currently retains intentional demo access, not production authentication.

The core application name is permanently JAHEZ / جاهز, never editable. The mobile header contains only the JAHEZ title and controls. Factory name and logo belong in official report headers, not the mobile header. Keep branding configuration in Settings and a neutral charcoal/white interface.

**Why:** The user explicitly requires one fixed product identity compatible with different factories.

**How to apply:** Do not expose an app-title setting. Archived reports retain the branding and targets from their own snapshot, not today's settings.

Manual timing corrections require a reason and retain an Edited flag plus audit history. Phase notes remain separate from timing edits.

**Why:** The user requires operator accountability and phase-specific text in reports and archives.

**How to apply:** Keep reasons mandatory for correction, restart, and clear; normal clock Start/Stop is not a manual correction. Preserve note text and edit history on later timer actions.
