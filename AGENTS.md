# Project workflow rules
- For every requested code/configuration change, complete relevant tests and build before delivery.
- Then commit the changes with a Conventional Commit message and push to the current branch's configured remote; sync with `git pull --rebase` first when safe. Never force-push, rewrite shared history, or include unrelated user changes.
- Deploy after a successful build when this project has a clearly configured deployment target and credentials/permissions are available. Verify health/live behavior. If deployment is not configured or fails, report that clearly; never claim it is live.
- Do not expose secrets; do not commit credentials, generated data, or unrelated files. For questions/discussion without requested changes, do not build, commit, push, or deploy.
