import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function createAuraApiMiddleware(groqKey, sarvamKey) {
  return async (req, res, next) => {
    const url = req.url || '';
    const isGroq = url.startsWith('/api/groq/');
    const isSarvam = url.startsWith('/api/sarvam/');
    if (!isGroq && !isSarvam) return next();

    try {
      const targetUrl = isGroq
        ? `https://api.groq.com/openai/v1/${url.slice('/api/groq/'.length)}`
        : `https://api.sarvam.ai/${url.slice('/api/sarvam/'.length)}`;

      const bodyBuffer =
        req.method === 'GET' || req.method === 'HEAD' ? undefined : await readRawBody(req);

      const headers = {};
      if (req.headers['content-type']) {
        headers['content-type'] = req.headers['content-type'];
      }
      if (isGroq && groqKey) {
        headers.Authorization = `Bearer ${groqKey}`;
      }
      if (isSarvam && sarvamKey) {
        headers['api-subscription-key'] = sarvamKey;
      }

      const upstream = await fetch(targetUrl, {
        method: req.method,
        headers,
        body: bodyBuffer,
      });

      res.statusCode = upstream.status;
      const contentType = upstream.headers.get('content-type');
      if (contentType) res.setHeader('Content-Type', contentType);
      const outBuf = Buffer.from(await upstream.arrayBuffer());
      res.end(outBuf);
    } catch (err) {
      res.statusCode = 502;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: err?.message || 'Upstream proxy error' }));
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const groqKey = env.GROQ_API_KEY || process.env.GROQ_API_KEY || '';
  const sarvamKey = env.SARVAM_API_KEY || process.env.SARVAM_API_KEY || '';
  const groqModel = env.GROQ_MODEL || process.env.GROQ_MODEL || 'openai/gpt-oss-20b';

  const auraApiPlugin = {
    name: 'aura-api-middleware',
    configureServer(server) {
      server.middlewares.use(createAuraApiMiddleware(groqKey, sarvamKey));
    },
    configurePreviewServer(server) {
      server.middlewares.use(createAuraApiMiddleware(groqKey, sarvamKey));
    },
  };

  return {
    plugins: [react(), auraApiPlugin],
    define: {
      __AURA_GROQ_MODEL__: JSON.stringify(groqModel),
    },
    optimizeDeps: {
      exclude: ['@mediapipe/tasks-vision'],
    },
    build: {
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks: {
            three: ['three', '@react-three/fiber', '@react-three/drei'],
            mediapipe: ['@mediapipe/tasks-vision'],
          },
        },
      },
    },
  };
});
