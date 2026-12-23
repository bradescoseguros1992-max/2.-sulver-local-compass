---
name: Sulver analytics privacy
description: Privacy boundary for visitor analytics and private customer records.
---

Visitor analytics must count only approved events, page paths without query strings, and timestamps. Do not store raw IP addresses or stable visitor identifiers. Customer contact details and chat history exist for support and must remain available only through authenticated admin endpoints.

**Why:** The project requirements explicitly exclude storing visitor IP addresses or collecting more information than needed for counts and customer support.

**How to apply:** When extending Sulver analytics or the admin panel, do not add cookies, fingerprinting, raw IP columns, or message contents to analytics events. Keep quote and conversation data behind server-side admin authentication.
