---
name: Integration compatibility
description: TypeScript compatibility requirements encountered adding storage and generated API mutations.
---
Generated API mutations use iterable browser headers; include DOM.Iterable in the web API client's TypeScript libraries.

**Why:** Mutation code generation succeeded but the subsequent type check failed on Headers.entries without the iterable declarations.

**How to apply:** Fix the consuming TypeScript configuration, never patch generated output.

The object-storage template's sign-URL JSON response needs an explicit response type under this workspace's strict TypeScript configuration.

**Why:** fetch response.json was typed unknown by the installed Node declarations.

**How to apply:** Keep the response shape constrained when updating the template rather than weakening project-wide compiler settings.
