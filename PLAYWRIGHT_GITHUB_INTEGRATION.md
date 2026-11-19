# Playwright GitHub Actions Integration

The Playwright Lab reads actual public GitHub Actions workflow runs using the GitHub REST API. The button **Run Real Tests on GitHub** opens the repository Actions page. Sign in, choose the Playwright workflow, and click **Run workflow** if that workflow supports `workflow_dispatch`. The portfolio refreshes every 30 seconds and also has a manual Refresh button.

**Security:** A public static website cannot securely call GitHub's authenticated workflow-dispatch endpoint. Never embed a personal access token in frontend JavaScript. One-click dispatch from the portfolio would require a secure server-side service with authentication, rate limiting and restricted permissions.

**Reporting:** GitHub's workflow-run endpoint exposes status/conclusion, not Playwright test counts. The UI intentionally shows dashes for total/passed/failed/skipped until a machine-readable report integration is implemented. Review the workflow logs and artifacts for accurate test-level results.

No changes to the GitHub repository were made.
