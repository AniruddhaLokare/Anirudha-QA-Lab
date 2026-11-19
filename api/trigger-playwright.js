const crypto = require('node:crypto');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const contentLength = Number(req.headers['content-length'] || 0);

  if (contentLength > 1024) {
    return res.status(413).json({
      error: 'Request too large'
    });
  }

  const token = process.env.GITHUB_ACTIONS_TOKEN;
  const passphrase = process.env.PLAYWRIGHT_TRIGGER_PASSPHRASE;
  const workflow = process.env.PLAYWRIGHT_WORKFLOW_FILE;

  if (!token || !passphrase || !workflow) {
    return res.status(503).json({ error: 'Server configuration incomplete' });
  }

  const provided = req.body?.passphrase;

  if (typeof provided !== 'string') {
    return res.status(401).json({ error: 'Invalid passphrase' });
  }

  const expectedHash = crypto.createHash('sha256').update(passphrase).digest();
  const providedHash = crypto.createHash('sha256').update(provided).digest();

  if (!crypto.timingSafeEqual(expectedHash, providedHash)) {
    return res.status(401).json({ error: 'Invalid passphrase' });
  }

  try {
    const response = await fetch(
      `https://api.github.com/repos/AniruddhaLokare/Ani-Playwright-Automation-Lab/actions/workflows/${encodeURIComponent(workflow)}/dispatches`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ref: 'main' })
      }
    );

    if (!response.ok) {
      console.error('GitHub workflow dispatch failed:', response.status);
      return res.status(502).json({
        error: 'Unable to start workflow',
        githubStatus: response.status
      });
    }

    return res.status(202).json({
      success: true,
      message: 'Playwright workflow triggered successfully'
    });

  } catch (error) {
    console.error('Workflow dispatch error:', error);
    return res.status(502).json({
      error: 'Unable to contact GitHub'
    });
  }
};