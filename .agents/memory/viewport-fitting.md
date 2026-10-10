---
name: Viewport fitting
description: Avoiding resize feedback errors and unreadable narrow columns in fixed phone views.
---
Reflow fitted content to use the full available width before scaling. Schedule measurements that modify an observed element's size outside the ResizeObserver callback with requestAnimationFrame.

**Why:** Scaling a fixed-width column wasted horizontal space and made Arabic text unnecessarily small. Synchronous resizing inside the observer caused repeated generic Vite runtime overlays even when console listeners showed no useful error.

**How to apply:** When changing automatic fitting, check navigation, translated text wrapping, expanded content, and dialogs. Preserve the animation-frame boundary around fitting calculations.
