import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const groqKey = env.GROQ_API_KEY || process.env.GROQ_API_KEY || '';
  const sarvamKey = env.SARVAM_API_KEY || process.env.SARVAM_API_KEY || '';
  const groqModel = env.GROQ_MODEL || process.env.GROQ_MODEL || 'openai/gpt-oss-20b';

  const proxyConfig = {
    '/api/groq': {
      target: 'https://api.groq.com/openai/v1',
      changeOrigin: true,
      rewrite: (p) => p.replace(/^\/api\/groq/, ''),
      configure: (proxy) => {
        proxy.on('proxyReq', (proxyReq) => {
          if (groqKey) proxyReq.setHeader('Authorization', `Bearer ${groqKey}`);
        });
      },
    },
    '/api/sarvam': {
      target: 'https://api.sarvam.ai',
      changeOrigin: true,
      rewrite: (p) => p.replace(/^\/api\/sarvam/, ''),
      configure: (proxy) => {
        proxy.on('proxyReq', (proxyReq) => {
          if (sarvamKey) proxyReq.setHeader('api-subscription-key', sarvamKey);
        });
      },
    },
  };

  return {
    plugins: [react()],
    define: {
      __AURA_GROQ_MODEL__: JSON.stringify(groqModel),
    },
    server: {
      proxy: proxyConfig,
    },
    preview: {
      proxy: proxyConfig,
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
