---
name: GitHub publishing in this workspace
description: Use the connected GitHub account to push this project from Replit.
---

GitHub REST calls are available through the GitHub integration, and Git push works through the connected `gh` CLI credential helper with a remote on `github.replit.internal`. GitHub returns the canonical repository URL on `github.com`.

**Why:** The connected account is authenticated through Replit's secure GitHub proxy; a direct push to `github.com` may not have credentials in this workspace.

**How to apply:** Check the connected GitHub user, use `gh auth setup-git`, push through the Replit GitHub proxy, then confirm the remote branch SHA matches the local commit. Never print or copy the token.
