// Vercel serverless function — proxies requests from the browser to the
// Anthropic API, keeping the API key safely on the server.
//
// Required Vercel environment variable:
//   ANTHROPIC_API_KEY = sk-ant-...

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: { message: 'Method not allowed' } });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({
      error: { message: 'ANTHROPIC_API_KEY env var is not set on the server.' },
    });
  }

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(req.body),
    });

    const data = await r.json();
    res.status(r.status).json(data);
  } catch (e) {
    console.error('[Claude proxy] error:', e);
    res.status(500).json({ error: { message: e.message || 'Proxy error' } });
  }
}
