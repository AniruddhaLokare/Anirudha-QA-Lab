/* Public GitHub Actions status. No simulated results and no exposed GitHub token. */
(() => {
  "use strict";
  const host = document.getElementById("playwrightLab");
  if (!host) return;
  const $ = (id) => host.querySelector("#" + id);
  const repo = "AniruddhaLokare/Ani-Playwright-Automation-Lab";
  const actionsUrl = `https://github.com/${repo}/actions`;
  const api = `https://api.github.com/repos/${repo}`;
  const log = (message) => {
    $("pwConsole").textContent = message;
  };
  const counts = (total = "—", passed = "—", failed = "—", skipped = "—") => {
    $("pwTotal").textContent = total;
    $("pwPassed").textContent = passed;
    $("pwFailed").textContent = failed;
    $("pwSkipped").textContent = skipped;
  };
  const statusText = (run) =>
    run.status !== "completed" ? run.status : run.conclusion || "unknown";
  async function refresh() {
    $("pwReset").disabled = true;
    log("> Fetching real GitHub Actions runs…");
    try {
      const res = await fetch(`${api}/actions/runs?per_page=20`, {
        headers: { Accept: "application/vnd.github+json" },
        cache: "no-store",
      });
      if (!res.ok)
        throw new Error(
          `GitHub API HTTP ${res.status}${res.status === 403 ? " (rate limit or access restriction)" : ""}`,
        );
      const body = await res.json();
      const runs = body.workflow_runs || [];
      const run =
        runs.find((r) =>
          /playwright|test|automation|ci/i.test(
            `${r.name || ""} ${r.path || ""}`,
          ),
        ) || runs[0];
      if (!run) {
        $("pwLiveConclusion").textContent = "NO RUNS";
        $("pwLiveUpdated").textContent = "—";
        $("pwCiCardTitle").textContent = "No workflow executions found";
        $("pwCiCardDescription").textContent =
          "Check the repository Actions tab and enable/run the workflow.";
        counts();
        $("pwProgress").style.width = "0%";
        log(
          "> No GitHub Actions runs are available yet. Open GitHub Actions to start a workflow.",
        );
        return;
      }
      const status = statusText(run);
      $("pwLiveConclusion").textContent = status
        .toUpperCase()
        .replaceAll("_", " ");
      $("pwLiveUpdated").textContent = `#${run.run_number}`;
      $("pwCiCardTitle").textContent = `Run #${run.run_number} · ${status}`;
      $("pwCiCardDescription").textContent =
        `Workflow: ${run.name || "GitHub Actions"} · ${run.created_at ? new Date(run.created_at).toLocaleString() : "date unavailable"}`;
      $("pwCiBranch").textContent = `BRANCH ${run.head_branch || "—"}`;
      $("pwCiTrigger").textContent = `TRIGGER ${run.event || "—"}`;
      if (
        typeof run.html_url === "string" &&
        run.html_url.startsWith(`https://github.com/${repo}/actions/runs/`)
      )
        $("pwViewRun").href = run.html_url;
      $("pwProgress").style.width = run.status === "completed" ? "100%" : "45%";
      // Fetch actual Playwright test counts
      counts();

      if (run.status === "completed") {
        try {
          const resultsResponse = await fetch("/api/playwright-results", {
            cache: "no-store",
          });

          const results = await resultsResponse.json();

          if (
            resultsResponse.ok &&
            results.available &&
            results.runId === run.id
          ) {
            counts(
              results.total,
              results.passed,
              results.failed,
              results.skipped,
            );
          }
        } catch (error) {
          console.warn("Test counts unavailable:", error.message);
        }
      }
      log(
        `> REAL GITHUB ACTIONS RUN #${run.run_number}\n> Status: ${status}\n> Workflow: ${run.name || "—"}\n> Branch: ${run.head_branch || "—"}\n> Trigger: ${run.event || "—"}\n> Started: ${run.run_started_at || run.created_at || "—"}\n> Test-level counts: retrieved from Playwright JSON report when available.\n> Open "View actual execution" for test logs and uploaded reports.\n> To launch another run, open GitHub Actions, choose the workflow and click Run workflow (if enabled).`,
      );
    } catch (err) {
      $("pwLiveConclusion").textContent = "UNAVAILABLE";
      $("pwCiCardTitle").textContent = "Unable to fetch CI status";
      $("pwCiCardDescription").textContent =
        "GitHub API may be rate-limited or inaccessible. Use the Actions link to verify.";
      counts();
      $("pwProgress").style.width = "0%";
      log(
        `> Live status unavailable: ${err.message}\n> Open GitHub Actions to view current runs.`,
      );
    } finally {
      $("pwReset").disabled = false;
    }
  }
  $("pwRun").addEventListener("click", async () => {
    const passphrase = window.prompt("Enter Playwright execution passphrase:");
    if (passphrase === null || !passphrase) return;

    const button = $("pwRun");
    button.disabled = true;
    log("> Requesting real Playwright execution...");

    try {
      const response = await fetch("/api/trigger-playwright", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passphrase }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to trigger workflow");
      }

      log(
        "> Playwright workflow triggered successfully!\n> GitHub Actions is starting the tests.\n> Waiting for execution status...",
      );

      setTimeout(refresh, 5000);
    } catch (error) {
      log(`> Execution request failed: ${error.message}`);
    } finally {
      button.disabled = false;
    }
  });
  $("pwFail").addEventListener("click", () =>
    window.open(
      `https://github.com/${repo}#installation--setup`,
      "_blank",
      "noopener,noreferrer",
    ),
  );
  $("pwReset").addEventListener("click", refresh);
  refresh();
  setInterval(() => {
    if (!document.hidden) refresh();
  }, 30000);
})();
