import { fileURLToPath, URL } from 'node:url'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Local dev middleware to serve /api serverless functions directly in `npm run dev`
function apiDevPlugin(): Plugin {
  return {
    name: 'api-dev-server',
    configureServer(server) {
      server.middlewares.use(async (req: IncomingMessage & { query?: Record<string, string> }, res: ServerResponse & { status?: (code: number) => ServerResponse; json?: (data: unknown) => ServerResponse }, next: () => void) => {
        const url = req.url ? req.url.split('?')[0] : '';

        // Rewrite /resume.pdf to /api/resume/file in dev
        if (url === '/resume.pdf') {
          req.url = '/api/resume/file';
        }

        const effectiveUrl = req.url ? req.url.split('?')[0] : '';

        if (effectiveUrl.startsWith('/api/')) {
          try {
            let handlerPath = '';
            if (effectiveUrl.startsWith('/api/auth')) {
              handlerPath = './api/auth.ts';
              const action = effectiveUrl.replace('/api/auth/', '').replace('/api/auth', '');
              req.query = req.query || {};
              if (action) req.query.action = action;
            } else if (effectiveUrl.startsWith('/api/resume')) {
              handlerPath = './api/resume.ts';
              const action = effectiveUrl.replace('/api/resume/', '').replace('/api/resume', '');
              req.query = req.query || {};
              if (action) req.query.action = action;
            } else if (effectiveUrl.startsWith('/api/portfolio')) {
              handlerPath = './api/portfolio.ts';
              const action = effectiveUrl.replace('/api/portfolio/', '').replace('/api/portfolio', '');
              req.query = req.query || {};
              if (action) req.query.action = action;
            }

            if (handlerPath) {
              const module = await server.ssrLoadModule(handlerPath);
              if (module.default) {
                if (!res.status) {
                  res.status = (code: number) => {
                    res.statusCode = code;
                    return res;
                  };
                }
                if (!res.json) {
                  res.json = (data: unknown) => {
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify(data));
                    return res;
                  };
                }
                return await module.default(req, res);
              }
            }
          } catch (err: unknown) {
            console.error('Local API dev server error:', err);
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            return res.end(
              JSON.stringify({ error: err instanceof Error ? err.message : 'Internal Server Error' })
            );
          }
        }
        next();
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  Object.assign(process.env, env);

  return {
    plugins: [react(), apiDevPlugin()],
    ssr: {
      external: ['@vercel/blob', 'jose'],
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    build: {
      sourcemap: false,
      chunkSizeWarningLimit: 1500,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (
              id.includes('node_modules/three') ||
              id.includes('@react-three') ||
              id.includes('node_modules/postprocessing')
            ) {
              return 'three-vendor';
            }
          },
        },
      },
    },
  };
})
