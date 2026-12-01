
/* Real Playwright execution status via Vercel backend.
   No simulated results and no exposed GitHub token. */

(() => {
  "use strict";

  const host = document.getElementById("playwrightLab");
  if (!host) return;

  const $ = (id) => host.querySelector("#" + id);

  const repo = "AniruddhaLokare/Ani-Playwright-Automation-Lab";
  const actionsUrl = `https://github.com/${repo}/actions`;

  let refreshing = false;
  let triggering = false;

  const log = (message) => {
    $("pwConsole").textContent = message;
  };

  const counts = (
    total = "—",
    passed = "—",
    failed = "—",
    skipped = "—"
  ) => {
    $("pwTotal").textContent = total;
    $("pwPassed").textContent = passed;
    $("pwFailed").textContent = failed;
    $("pwSkipped").textContent = skipped;
  };

  const statusText = (run) =>
    run.status !== "completed"
      ? run.status
      : run.conclusion || "unknown";

  async function refresh() {
    if (refreshing || triggering) return;

    refreshing = true;
    $("pwReset").disabled = true;

    log("> Fetching real Playwright execution results...");

    try {
      // Single authenticated backend endpoint
      const response = await fetch("/api/playwright-results");

      const run = await response.json();

      if (!response.ok) {
        throw new Error(
          run.error || `Backend API HTTP ${response.status}`
        );
      }

      if (!run.runId || !run.status) {
        throw new Error("Invalid workflow response");
      }

      const status = statusText(run);

      // Live CI status
      $("pwLiveConclusion").textContent = status
        .toUpperCase()
        .replaceAll("_", " ");

      $("pwLiveUpdated").textContent = `#${run.runNumber}`;

      // Execution details
      $("pwCiCardTitle").textContent =
        `Run #${run.runNumber} · ${status}`;

      $("pwCiCardDescription").textContent =
        `Workflow: ${run.workflowName || "GitHub Actions"} · ${
          run.createdAt
            ? new Date(run.createdAt).toLocaleString()
            : "Date unavailable"
        }`;

      $("pwCiBranch").textContent =
        `BRANCH ${run.branch || "—"}`;

      $("pwCiTrigger").textContent =
        `TRIGGER ${run.trigger || "—"}`;

      // Verified GitHub execution link
      $("pwViewRun").href = actionsUrl;

      if (
        typeof run.htmlUrl === "string" &&
        run.htmlUrl.startsWith(`${actionsUrl}/runs/`)
      ) {
        $("pwViewRun").href = run.htmlUrl;
      }

      // Workflow progress indicator
      $("pwProgress").style.width =
        run.status === "completed"
          ? "100%"
          : run.status === "in_progress"
            ? "45%"
            : "10%";

      // Actual Playwright test counts
      if (run.available) {
        counts(
          run.total,
          run.passed,
          run.failed,
          run.skipped
        );

        const duration =
          typeof run.duration === "number"
            ? `${(run.duration / 1000).toFixed(2)} seconds`
            : "Unavailable";

        log(
          `> REAL GITHUB ACTIONS RUN #${run.runNumber}\n` +
          `> Status: ${status.toUpperCase()}\n` +
          `> Workflow: ${run.workflowName || "—"}\n` +
          `> Branch: ${run.branch || "—"}\n` +
          `> Trigger: ${run.trigger || "—"}\n` +
          `> Started: ${run.startedAt || run.createdAt || "—"}\n` +
          `> Total Tests: ${run.total}\n` +
          `> Passed: ${run.passed}\n` +
          `> Failed: ${run.failed}\n` +
          `> Skipped: ${run.skipped}\n` +
          `> Flaky: ${run.flaky}\n` +
          `> Pass Rate: ${run.passRate}%\n` +
          `> Duration: ${duration}\n` +
          `> Results verified from Playwright JSON report.\n` +
          `> Open "View actual execution" for detailed logs.`
        );

      } else {
        counts();

        log(
          `> REAL GITHUB ACTIONS RUN #${run.runNumber}\n` +
          `> Status: ${status.toUpperCase()}\n` +
          `> ${run.message || "Waiting for test results..."}\n` +
          `> Dashboard refreshes automatically every 30 seconds.`
        );
      }

    } catch (error) {
      $("pwLiveConclusion").textContent = "UNAVAILABLE";
      $("pwLiveUpdated").textContent = "—";

      $("pwCiCardTitle").textContent =
        "Unable to fetch CI status";

      $("pwCiCardDescription").textContent =
        "Live execution data is temporarily unavailable.";

      $("pwProgress").style.width = "0%";

      counts();

      log(
        `> Live status unavailable: ${error.message}\n` +
        `> Try Refresh CI Status or view GitHub Actions.`
      );

    } finally {
      refreshing = false;
      $("pwReset").disabled = false;
    }
  }

  // Trigger real Playwright workflow
  $("pwRun").addEventListener("click", async () => {
    if (triggering || refreshing) return;

    const passphrase = window.prompt(
      "Enter Playwright execution passphrase:"
    );

    if (!passphrase) return;

    const button = $("pwRun");

    triggering = true;
    button.disabled = true;

    log("> Requesting real Playwright execution...");

    try {
      const response = await fetch("/api/trigger-playwright", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ passphrase })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to trigger workflow"
        );
      }

      log(
        "> Playwright workflow triggered successfully!\n" +
        "> GitHub Actions is starting the tests.\n" +
        "> Waiting for real execution results..."
      );

      // Allow time for GitHub and backend cache to update
      setTimeout(refresh, 35000);

    } catch (error) {
      log(`> Execution request failed: ${error.message}`);

    } finally {
      triggering = false;
      button.disabled = false;
    }
  });

  // Existing local dashboard setup button
  $("pwFail").addEventListener("click", () =>
    window.open(
      `https://github.com/${repo}#installation--setup`,
      "_blank",
      "noopener,noreferrer"
    )
  );

  // Manual refresh
  $("pwReset").addEventListener("click", refresh);

  // Initial execution status
  refresh();

  // Automatic refresh every 30 seconds
  setInterval(() => {
    if (!document.hidden) refresh();
  }, 30000);

})();
