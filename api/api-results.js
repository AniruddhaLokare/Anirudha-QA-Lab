const AdmZip = require("adm-zip");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({
      error: "Method not allowed",
    });
  }

  const token = process.env.GITHUB_ACTIONS_TOKEN;
  const workflow = process.env.API_WORKFLOW_FILE || 'api-tests.yml';
  const repo = "AniruddhaLokare/Ani-API-Automation-Lab";
  const api = `https://api.github.com/repos/${repo}`;

  if (!token) {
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
      { headers }
    );

    if (!runsResponse.ok) {
      throw new Error(
        `Unable to fetch workflow runs: ${runsResponse.status}`
      );
    }

    const runsData = await runsResponse.json();
    const run = runsData.workflow_runs?.[0];

    if (!run) {
      return res.status(404).json({
        available: false,
        error: "No workflow runs found",
      });
    }

    // Common workflow details
    const runDetails = {
      runId: run.id,
      runNumber: run.run_number,
      status: run.status,
      conclusion: run.conclusion,
      workflowName: run.name,
      branch: run.head_branch,
      trigger: run.event,
      createdAt: run.created_at,
      startedAt: run.run_started_at,
      htmlUrl: run.html_url,
    };

    // Short CDN cache for successful responses
    const sendResult = (data, seconds = 30) => {
      res.setHeader(
        "Vercel-CDN-Cache-Control",
        `public, s-maxage=${seconds}`
      );

      return res.status(200).json({
        ...runDetails,
        ...data,
      });
    };

    // Workflow is still running
    if (run.status !== "completed") {
      return sendResult({
        available: false,
        message: "Workflow execution in progress",
      }, 15);
    }

    try {
      // Fetch artifacts for latest execution
      const artifactsResponse = await fetch(
        `${api}/actions/runs/${run.id}/artifacts`,
        { headers }
      );

      if (!artifactsResponse.ok) {
        throw new Error("Unable to fetch artifacts");
      }

      const artifactsData = await artifactsResponse.json();

      const artifact = artifactsData.artifacts?.find(
        (item) =>
          (item.name === "playwright-api-results" ||
            item.name === "api-results") &&
          !item.expired
      );

      if (!artifact) {
        return sendResult({
          available: false,
          message: "API results artifact not found (counts unavailable)",
        }, 15);
      }

      // Download artifact ZIP
      const downloadResponse = await fetch(
        `${api}/actions/artifacts/${artifact.id}/zip`,
        { headers }
      );

      if (!downloadResponse.ok) {
        throw new Error("Unable to download artifact");
      }

      const buffer = Buffer.from(
        await downloadResponse.arrayBuffer()
      );

      const zip = new AdmZip(buffer);

      const reportEntry = zip.getEntries().find(
        (entry) =>
          !entry.isDirectory &&
          /(^|\/)results\.json$/.test(entry.entryName)
      );

      if (!reportEntry) {
        return sendResult({
          available: false,
          message: "results.json not found",
        });
      }

      const report = JSON.parse(
        reportEntry.getData().toString("utf8")
      );

      const stats = report.stats;

      if (
        !stats ||
        !["expected", "unexpected", "skipped", "flaky"].every(
          (key) =>
            Number.isInteger(stats[key]) &&
            stats[key] >= 0
        )
      ) {
        throw new Error("Invalid report statistics");
      }

      const passed = stats.expected + stats.flaky;
      const failed = stats.unexpected;
      const skipped = stats.skipped;
      const flaky = stats.flaky;
      const total = passed + failed + skipped;

      // Return real execution results
      return sendResult({
        available: true,
        total,
        passed,
        failed,
        skipped,
        flaky,
        duration: stats.duration,
        passRate:
          total > 0
            ? Number(((passed / total) * 100).toFixed(2))
            : 0,
      });

    } catch (error) {
      console.error("API artifact:", error.message);

      // Preserve CI status even when counts are unavailable
      return sendResult({
        available: false,
        message: "Test report temporarily unavailable",
      }, 15);
    }

  } catch (error) {
    console.error("API results:", error.message);

    return res.status(502).json({
      available: false,
      error: "Unable to retrieve API results",
    });
  }
};
