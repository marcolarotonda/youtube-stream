import jwt from '@fastify/jwt';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

export const JWT_ISSUER = 'old-world-authenticator';

export default fp(async (app: FastifyInstance, opts: { publicKey: string }) => {
    app.register(jwt, {
        secret: {
            public: opts.publicKey,
        },
        verify: {
            algorithms: ['RS256'],
            allowedIss: JWT_ISSUER,
            requiredClaims: ['userId', 'email', 'roles'],
        },
    });
});
