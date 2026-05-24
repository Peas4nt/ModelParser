import express   from 'express';
import helmet    from 'helmet';
import cors      from 'cors';
import rateLimit from 'express-rate-limit';

import scrapperRouter from './api/v0/scrapper.js';
import { sequelize }  from './database/models/index.js';

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

const app = express();

app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc:     ["'self'"],
                scriptSrc:      ["'self'"],
                objectSrc:      ["'none'"],
                frameAncestors: ["'none'"],
            },
        },
        frameguard:                   { action: 'deny' },
        noSniff:                      true,
        referrerPolicy:               { policy: 'no-referrer' },
        permittedCrossDomainPolicies: { permittedPolicies: 'none' },
    })
);

app.use((_, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
});

app.use(
    cors({
        origin(origin, callback) {
            if (!origin) return callback(null, true);
            if (allowedOrigins.includes(origin)) return callback(null, true);
            callback(new Error(`CORS: origin '${origin}' not allowed`));
        },
        methods:        ['GET', 'POST'],
        allowedHeaders: ['Content-Type'],
        credentials:    false,
    })
);

const limiter = rateLimit({
    windowMs:        15 * 60 * 1000,
    max:             100,
    standardHeaders: true,
    legacyHeaders:   false,
    message:         { error: 'Too many requests — please try again later.' },
});
app.use('/api/', limiter);

app.use(express.json({ limit: '1mb' }));

app.use('/api/v0/scrapper', scrapperRouter);

app.get('/health', (_, res) => res.json({ status: 'ok' }));

app.use((_, res) => res.status(404).json({ error: 'Not found.' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
    console.error('[Express] Unhandled error:', err.message);
    res.status(500).json({ error: 'An unexpected error occurred.' });
});

const PORT = parseInt(process.env.PORT || '3000', 10);

sequelize
    .authenticate()
    .then(() => {
        console.log('[DB] Connected.');
        app.listen(PORT, '0.0.0.0', () => {
            console.log(`[API] Listening on http://0.0.0.0:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('[DB] Connection failed:', err.message);
        process.exit(1);
    });

export default app;
