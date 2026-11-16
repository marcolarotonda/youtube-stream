import jwt from '@fastify/jwt';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

/** Issuer of the tokens signed by auth-server. */
export const JWT_ISSUER = 'old-world-authenticator';

/**
 * Header `typ` of access tokens (RFC 9068). auth-server signs refresh tokens with the same key
 * and issuer but header `typ` JWT: checking it keeps a refresh token (valid 30 days) out of the API.
 */
export const ACCESS_TOKEN_TYP = 'at+jwt';

export default fp(async (app: FastifyInstance, opts: { publicKey: string }) => {
    app.register(jwt, {
        secret: {
            public: opts.publicKey,
        },
        verify: {
            algorithms: ['RS256'],
            allowedIss: JWT_ISSUER,
            checkTyp: ACCESS_TOKEN_TYP,
            requiredClaims: ['iss', 'userId', 'email', 'roles'],
        },
    });
});
