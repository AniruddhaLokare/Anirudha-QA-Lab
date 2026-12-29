
const crypto = require('node:crypto');
const { Redis } = require('@upstash/redis');

const COOLDOWN = 120;
const DAILY_LIMIT = 20;

const RESERVE_EXECUTION = `
  if redis.call('EXISTS', KEYS[1]) == 1 then
    return {0, redis.call('TTL', KEYS[1])}
  end

  local count = tonumber(redis.call('GET', KEYS[2]) or '0')

  if count >= tonumber(ARGV[2]) then
    return {-1, count}
  end

  redis.call('SET', KEYS[1], '1', 'EX', ARGV[1])

  count = redis.call('INCR', KEYS[2])
  redis.call('EXPIRE', KEYS[2], 172800)

  return {1, count}
`;

async function githubError(response) {
  let message = '';
  try {
    const data = await response.clone().json();
    message = typeof data?.message === 'string' ? data.message.slice(0, 160) : '';
  } catch {}
  return message ? `GitHub ${response.status}: ${message}` : `GitHub ${response.status}`;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      error: 'Method not allowed'
    });
  }

  const contentLength = Number(
    req.headers['content-length'] || 0
  );

  if (contentLength > 1024) {
    return res.status(413).json({
      error: 'Request too large'
    });
  }

  const token = process.env.GITHUB_ACTIONS_TOKEN;
  const passphrase = process.env.PLAYWRIGHT_TRIGGER_PASSPHRASE;
  const workflow = process.env.PLAYWRIGHT_WORKFLOW_FILE;
  const redisUrl = process.env.KV_REST_API_URL;
  const redisToken = process.env.KV_REST_API_TOKEN;

  if (
    !token ||
    !passphrase ||
    !workflow ||
    !redisUrl ||
    !redisToken
  ) {
    const missing = [
      !token && 'GITHUB_ACTIONS_TOKEN',
      !passphrase && 'PLAYWRIGHT_TRIGGER_PASSPHRASE', !workflow && 'PLAYWRIGHT_WORKFLOW_FILE',
      !redisUrl && 'KV_REST_API_URL',
      !redisToken && 'KV_REST_API_TOKEN'
    ].filter(Boolean);
    return res.status(503).json({
      error: `Server configuration incomplete (missing: ${missing.join(', ')})`
    });
  }

  const provided = req.body?.passphrase;

  if (
    typeof provided !== 'string' ||
    provided.length > 256
  ) {
    return res.status(401).json({
      error: 'Invalid passphrase'
    });
  }

  const expectedHash = crypto
    .createHash('sha256')
    .update(passphrase)
    .digest();

  const providedHash = crypto
    .createHash('sha256')
    .update(provided)
    .digest();

  if (!crypto.timingSafeEqual(expectedHash, providedHash)) {
    return res.status(401).json({
      error: 'Invalid passphrase'
    });
  }

  const redis = new Redis({
    url: redisUrl,
    token: redisToken
  });

  const repo =
    'AniruddhaLokare/Ani-Playwright-Automation-Lab';

  const api = `https://api.github.com/repos/${repo}`;

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json'
  };

  try {
    const today = new Date().toISOString().slice(0, 10);

    const cooldownKey = 'qa-lab:execution:cooldown';
    const dailyKey = `qa-lab:execution:daily:${today}`;

    // Atomic cooldown and daily limit protection
    const result = await redis.eval(
      RESERVE_EXECUTION,
      [cooldownKey, dailyKey],
      [COOLDOWN, DAILY_LIMIT]
    );

    const [allowed, value] = result;

    if (allowed === 0) {
      const retryAfter = Math.max(1, Number(value));

      res.setHeader('Retry-After', String(retryAfter));

      return res.status(429).json({
        error: `Please wait ${retryAfter} seconds before starting another execution.`,
        retryAfter
      });
    }

    if (allowed === -1) {
      return res.status(429).json({
        error: 'Daily demo execution limit reached. Please try again tomorrow.'
      });
    }

    if (allowed !== 1) {
      throw new Error('Unexpected rate limiter response');
    }

    // Check for existing active workflow executions
    const runsResponse = await fetch(
      `${api}/actions/workflows/${encodeURIComponent(workflow)}/runs?per_page=10`,
      { headers }
    );

    if (!runsResponse.ok) {
      await redis.del(cooldownKey).catch(() => {});
      const detail = await githubError(runsResponse);
      return res.status(502).json({
        error: `Unable to verify workflow status (${detail}). Check the GitHub token can access this repository.`
      });
    }

    const runsData = await runsResponse.json();

    const activeRun = runsData.workflow_runs?.find(
      run => run.status !== 'completed'
    );

    if (activeRun) {
      await redis.del(cooldownKey).catch(() => {});
      return res.status(409).json({
        error: 'A Playwright execution is already active. Please wait until it completes.'
      });
    }

    // Trigger real GitHub Actions execution
    const response = await fetch(
      `${api}/actions/workflows/${encodeURIComponent(workflow)}/dispatches`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ref: 'main'
        })
      }
    );

    if (!response.ok) {
      await redis.del(cooldownKey).catch(() => {});
      const detail = await githubError(response);
      console.error('GitHub workflow dispatch failed:', detail);
      const hint = response.status === 403
        ? 'The GitHub token likely lacks Actions write permission for this repository.'
        : response.status === 404
          ? 'Workflow or repository not accessible to the GitHub token.'
          : response.status === 422
            ? 'Workflow cannot be dispatched (missing workflow_dispatch or wrong ref).'
            : 'Please try again later.';
      return res.status(502).json({
        error: `Unable to start workflow (${detail}). ${hint}`
      });
    }

    return res.status(202).json({
      success: true,
      message: 'Playwright workflow triggered successfully',
      cooldownSeconds: COOLDOWN,
      remainingToday: Math.max(
        0,
        DAILY_LIMIT - Number(value)
      )
    });

  } catch (error) {
    console.error('Workflow execution request failed');

    return res.status(503).json({
      error: 'Execution service temporarily unavailable. Please try again later.'
    });
  }
};
