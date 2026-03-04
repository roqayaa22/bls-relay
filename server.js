const express = require('express');
const fetch = require('node-fetch');
const { HttpsProxyAgent } = require('https-proxy-agent');

const app = express();
app.use(express.json({ limit: '5mb' }));

const RELAY_SECRET = process.env.RELAY_SECRET || 'changeme';
const PROXY_STRING = process.env.DECODO_PROXY || '';

function buildProxyAgent() {
  const [host, port, user, pass] = PROXY_STRING.split(':');
  return new HttpsProxyAgent(`http://${user}:${pass}@${host}:${port}`);
}

app.use((req, res, next) => {
  const secret = req.headers['x-relay-secret'];
  if (secret !== RELAY_SECRET) return res.status(401).json({ error: 'Unauthorized' });
  next();
});

app.post('/relay', async (req, res) => {
  const { url, method = 'GET', headers = {}, body } = req.body;
  if (!url || !url.startsWith('https://www.blsspainmorocco.net')) {
    return res.status(400).json({ error: 'URL invalide' });
  }
  const agent = PROXY_STRING ? buildProxyAgent() : undefined;
  const fetchOptions = { method, headers, redirect: 'manual' };
  if (agent) fetchOptions.agent = agent;
  if (body && method !== 'GET') fetchOptions.body = body;
  const r = await fetch(url, fetchOptions);
  const setCookie = r.headers.raw()['set-cookie'] || [];
  const responseHeaders = {};
  r.headers.forEach((v, k) => { responseHeaders[k] = v; });
  const text = await r.text();
  return res.json({ status: r.status, headers: responseHeaders, set_cookie: setCookie, body: text });
});

app.get('/health', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`BLS Relay running on port ${PORT}`));
