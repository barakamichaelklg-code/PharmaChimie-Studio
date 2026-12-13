import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { createAdminSecurityController } from './src/server/adminSecurity.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const adminSecurity = createAdminSecurityController();

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const verified = adminSecurity.verifyToken(req.headers.authorization);
  if (!verified.valid) {
    res.status(401).json({ error: 'Authentification Administrateur requise ou expirée.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline HTTP security headers (safe inside iframe preview & Google OAuth popups)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  // Never cache sensitive admin responses in browser or proxies
  app.use('/api/admin', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  app.use(express.json({ limit: '64kb' }));
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Corps de requête JSON invalide.' });
      return;
    }
    next(err);
  });

  // Scalable bounded per-IP rate limiter helper
  const createIpLimiter = (windowMs: number, maxPerWindow: number, message: string) => {
    const hits = new Map<string, { count: number; resetAt: number }>();
    return (req: Request, res: Response, next: NextFunction): void => {
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      const now = Date.now();
      const record = hits.get(ip);
      if (!record || now >= record.resetAt) {
        hits.set(ip, { count: 1, resetAt: now + windowMs });
        if (hits.size > 4000) {
          for (const [key, val] of hits) {
            if (now >= val.resetAt) hits.delete(key);
          }
          if (hits.size > 4000) {
            const oldestKey = hits.keys().next().value;
            if (oldestKey !== undefined) hits.delete(oldestKey);
          }
        }
        next();
        return;
      }
      if (record.count >= maxPerWindow) {
        const waitSec = Math.ceil((record.resetAt - now) / 1000);
        res.setHeader('Retry-After', String(waitSec));
        res.status(429).json({
          error: `${message} Réessayez dans ${waitSec} s.`,
        });
        return;
      }
      record.count += 1;
      next();
    };
  };

  const rateLimitAuth = createIpLimiter(60_000, 25, 'Trop de requêtes d’authentification.');
  const rateLimitApi = createIpLimiter(60_000, 120, 'Trop de requêtes API.');

  app.use('/api', rateLimitApi);

  // Health & readiness probe for scaling / load balancers
  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ status: 'ok', uptimeSec: Math.round(process.uptime()) });
  });

  // Public operational controls (non-sensitive, short edge cache)
  app.get('/api/app-config', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=30');
    res.json({ config: adminSecurity.getConfig() });
  });

  // Admin auth status
  app.get('/api/admin/status', (_req, res) => {
    res.json({ mode: adminSecurity.getMode() });
  });

  // One-time initial claim when ADMIN_ACCESS_CODE env var is not configured
  app.post('/api/admin/claim', rateLimitAuth, (req, res) => {
    const result = adminSecurity.claimCode(req.body?.code);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error, mode: result.mode });
      return;
    }
    res.status(result.status).json({
      token: result.token,
      expiresAt: result.expiresAt,
      mode: result.mode,
    });
  });

  // Verify passcode & issue signed HMAC Bearer token (per-IP brute-force protection)
  app.post('/api/admin/login', rateLimitAuth, (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const result = adminSecurity.loginWithCode(req.body?.code, Date.now(), clientIp);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error, mode: result.mode });
      return;
    }
    res.status(result.status).json({
      token: result.token,
      expiresAt: result.expiresAt,
      mode: result.mode,
    });
  });

  // Verify existing Bearer token
  app.post('/api/admin/verify', rateLimitAuth, (req, res) => {
    const verified = adminSecurity.verifyToken(req.headers.authorization);
    if (!verified.valid || !verified.payload) {
      res.status(401).json({ valid: false });
      return;
    }
    res.json({ valid: true, expiresAt: verified.payload.exp });
  });

  app.post('/api/admin/logout', requireAdminAuth, (req, res) => {
    adminSecurity.revokeToken(req.headers.authorization);
    adminSecurity.recordAudit('LOGOUT', 'Session Administrateur verrouillée et jeton révoqué.');
    res.json({ ok: true });
  });

  // Protected Admin control endpoints
  app.put('/api/admin/config', requireAdminAuth, (req, res) => {
    const updated = adminSecurity.updateConfig(req.body);
    if (!updated.ok) {
      res.status(updated.status).json({ error: updated.error });
      return;
    }
    res.json({
      config: updated.config,
      audit: adminSecurity.getAuditLog(),
    });
  });

  app.get('/api/admin/audit', requireAdminAuth, (_req, res) => {
    res.json({ audit: adminSecurity.getAuditLog() });
  });

  // Mount Vite middleware in dev, or serve static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const BLOCKED_DEV_PATHS = /^\/(\.env.*|firestore\.rules|firebase-blueprint\.json|security_spec\.md|walkthrough\.md|server\.ts)$/i;
    app.use((req, res, next) => {
      if (
        BLOCKED_DEV_PATHS.test(req.path) ||
        (req.path.toLowerCase() === '/firebase-applet-config.json' && !('import' in req.query))
      ) {
        res.status(404).end();
        return;
      }
      next();
    });
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1h',
      })
    );
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-store');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PharmaChimie server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
