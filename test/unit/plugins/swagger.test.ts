import { authenticate } from '@/hooks/auth.hooks.js';
import swagger, { DOCS_PREFIX } from '@/plugins/swagger.js';
import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

let app: FastifyInstance;

// every token is invalid: only the routes skipped by the hook answer
const jwtVerify = vi.fn().mockRejectedValue(new Error('invalid token'));

beforeAll(async () => {
    app = Fastify();
    app.decorateRequest('jwtVerify', function () {
        return jwtVerify();
    });
    app.register(swagger);
    app.addHook('onRequest', authenticate);
    // in a plugin, as the app registers its routes: swagger sees only the routes
    // registered after it is loaded
    app.register(async (api) => {
        api.get('/api/private', async () => 'ok');
    });
    await app.ready();
});

afterAll(async () => {
    await app.close();
});

describe('swagger UI', () => {
    it('serves the UI without a token', async () => {
        const response = await app.inject({
            method: 'GET',
            url: `${DOCS_PREFIX}/`,
        });
        expect(response.statusCode).toBe(200);
        expect(response.headers['content-type']).toContain('text/html');
    });

    it('serves the OpenAPI document with the bearer scheme', async () => {
        const response = await app.inject({
            method: 'GET',
            url: `${DOCS_PREFIX}/json`,
        });
        expect(response.statusCode).toBe(200);
        const doc = response.json();
        expect(doc.components.securitySchemes.bearerAuth).toMatchObject({
            type: 'http',
            scheme: 'bearer',
        });
        expect(Object.keys(doc.paths)).toContain('/api/private');
    });

    it('still protects the other routes', async () => {
        const response = await app.inject({
            method: 'GET',
            url: '/api/private',
        });
        expect(response.statusCode).toBe(401);
    });
});
