const AdmZip = require("adm-zip");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({
      error: "Method not allowed",
    });
  }

  const token = process.env.GITHUB_ACTIONS_TOKEN;
  const workflow = process.env.PLAYWRIGHT_WORKFLOW_FILE;
  const repo = "AniruddhaLokare/Ani-Playwright-Automation-Lab";
  const api = `https://api.github.com/repos/${repo}`;

  if (!token || !workflow) {
    return res.status(503).json({
      error: "Server configuration incomplete",
    });
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  try {
    // Fetch latest workflow execution
    const runsResponse = await fetch(
      `${api}/actions/workflows/${encodeURIComponent(workflow)}/runs?branch=main&per_page=1`,
      { headers },
    );

    if (!runsResponse.ok) {
      throw new Error("Unable to fetch workflow runs");
    }

    const runsData = await runsResponse.json();
    const run = runsData.workflow_runs?.[0];

    if (!run) {
      return res.status(404).json({
        error: "No workflow runs found",
      });
    }

    if (run.status !== "completed") {
      return res.status(202).json({
        available: false,
        status: run.status,
        runId: run.id,
        runNumber: run.run_number,
      });
    }

    // Fetch artifacts for this execution
    const artifactsResponse = await fetch(
      `${api}/actions/runs/${run.id}/artifacts`,
      { headers },
    );

    if (!artifactsResponse.ok) {
      throw new Error("Unable to fetch artifacts");
    }

    const artifactsData = await artifactsResponse.json();

    const artifact = artifactsData.artifacts?.find(
      (item) => item.name === "playwright-results" && !item.expired,
    );

    if (!artifact) {
      return res.status(404).json({
        error: "Playwright results artifact not found",
      });
    }

    // Download artifact ZIP
    const downloadResponse = await fetch(
      `${api}/actions/artifacts/${artifact.id}/zip`,
      { headers },
    );

    if (!downloadResponse.ok) {
      throw new Error("Unable to download artifact");
    }

    const buffer = Buffer.from(await downloadResponse.arrayBuffer());

    const zip = new AdmZip(buffer);

    const reportEntry = zip
      .getEntries()
      .find(
        (entry) =>
          !entry.isDirectory && /(^|\/)results\.json$/.test(entry.entryName),
      );

    if (!reportEntry) {
      return res.status(404).json({
        error: "results.json not found",
      });
    }

    const report = JSON.parse(reportEntry.getData().toString("utf8"));

    const stats = report.stats;

    if (
      !stats ||
      !["expected", "unexpected", "skipped", "flaky"].every(
        (key) => Number.isInteger(stats[key]) && stats[key] >= 0,
      )
    ) {
      throw new Error("Invalid report statistics");
    }

    const passed = stats.expected + stats.flaky;
    const failed = stats.unexpected;
    const skipped = stats.skipped;
    const flaky = stats.flaky;
    const total = passed + failed + skipped;

    return res.status(200).json({
      available: true,
      runId: run.id,
      runNumber: run.run_number,
      status: run.status,
      conclusion: run.conclusion,
      total,
      passed,
      failed,
      skipped,
      flaky,
      duration: stats.duration,
    });
  } catch (error) {
    console.error("Playwright results:", error.message);

    return res.status(502).json({
      error: "Unable to retrieve Playwright results",
    });
  }
};
