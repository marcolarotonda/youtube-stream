import swagger from '@fastify/swagger';
import swaggerUI from '@fastify/swagger-ui';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

/**
 * Swagger UI and the OpenAPI document (/docs/json). Outside the API prefix: in production
 * Nginx doesn't proxy it, so it's reachable only through an SSH tunnel to the service port.
 * No token needed to open it (see the auth hook); "Authorize" takes an access token to try
 * the API.
 */
export const DOCS_PREFIX = '/docs';

// fp: not encapsulated, so swagger sees the routes of the whole app
export default fp(async (app: FastifyInstance) => {
    app.register(swagger, {
        openapi: {
            info: {
                title: 'YouTube stream API',
                description: 'Synchronized music playback',
                version: '1.0.0',
            },
            components: {
                securitySchemes: {
                    bearerAuth: {
                        type: 'http',
                        scheme: 'bearer',
                        bearerFormat: 'JWT',
                    },
                },
            },
            security: [{ bearerAuth: [] }],
        },
    });

    app.register(swaggerUI, {
        routePrefix: DOCS_PREFIX,
    });
});
