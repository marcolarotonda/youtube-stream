import { authenticate } from '@/hooks/auth.hooks.js';
import jwtPlugin, { ACCESS_TOKEN_TYP, JWT_ISSUER } from '@/plugins/jwt.js';
import jwt from '@fastify/jwt';
import Fastify, { type FastifyInstance } from 'fastify';
import { generateKeyPairSync } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/** Token verification as wired in app.ts: the real jwt plugin and hook, real RS256 tokens. */

function keyPair() {
    return generateKeyPairSync('rsa', {
        modulusLength: 2048,
        publicKeyEncoding: { type: 'spki', format: 'pem' },
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
}

const authKeys = keyPair();
const otherKeys = keyPair();

const claims = {
    userId: 'user-id',
    email: 'user@mail.com',
    roles: ['user'],
};

let app: FastifyInstance;
/** Plays auth-server: signs with its private key. */
let authServer: FastifyInstance;
let otherServer: FastifyInstance;

async function signer(privateKey: string, publicKey: string) {
    const signerApp = Fastify();
    signerApp.register(jwt, {
        secret: { private: privateKey, public: publicKey },
    });
    await signerApp.ready();
    return signerApp;
}

type SignOptions = {
    /** null signs a token without `iss`. */
    iss?: string | null;
    /** Header `typ`: auth-server signs access tokens `at+jwt`, refresh tokens the default `JWT`. */
    typ?: string;
    by?: FastifyInstance;
    expiresIn?: string | number;
};

function sign(
    payload: object,
    {
        iss = JWT_ISSUER,
        typ = ACCESS_TOKEN_TYP,
        by = authServer,
        expiresIn = '15m',
    }: SignOptions = {},
): string {
    return by.jwt.sign(payload, {
        algorithm: 'RS256',
        ...(iss !== null && { iss }),
        expiresIn,
        header: { alg: 'RS256', typ },
    });
}

beforeAll(async () => {
    authServer = await signer(authKeys.privateKey, authKeys.publicKey);
    otherServer = await signer(otherKeys.privateKey, otherKeys.publicKey);

    app = Fastify();
    app.register(jwtPlugin, { publicKey: authKeys.publicKey });
    app.addHook('onRequest', authenticate);
    app.get('/public', { config: { public: true } }, async () => 'ok');
    app.get('/private', async (req) => req.user);
    await app.ready();
});

afterAll(async () => {
    await Promise.all([app.close(), authServer.close(), otherServer.close()]);
});

function get(token?: string) {
    return app.inject({
        method: 'GET',
        url: '/private',
        headers: token ? { authorization: `Bearer ${token}` } : {},
    });
}

describe('access token verification', () => {
    it('accepts an access token and exposes its claims', async () => {
        const response = await get(sign(claims));
        expect(response.statusCode).toBe(200);
        expect(response.json()).toMatchObject(claims);
    });

    it('lets public routes through without a token', async () => {
        const response = await app.inject({ method: 'GET', url: '/public' });
        expect(response.statusCode).toBe(200);
    });
    it.each([
        ['no token', () => undefined],
        ['a malformed token', () => 'not-a-jwt'],
        [
            'a refresh token',
            () =>
                sign(
                    { sub: 'user-id', jti: 'jti' },
                    { typ: 'JWT', expiresIn: '30d' },
                ),
        ],
        [
            'a token with all the claims but header typ JWT',
            () => sign(claims, { typ: 'JWT' }),
        ],
        [
            'a token without roles',
            () => sign({ userId: 'user-id', email: 'user@mail.com' }),
        ],
        ['a token without issuer', () => sign(claims, { iss: null })],
        [
            'a token of another issuer',
            () => sign(claims, { iss: 'someone-else' }),
        ],
        [
            'a token signed with another key',
            () => sign(claims, { by: otherServer }),
        ],
        ['an expired token', () => sign(claims, { expiresIn: -10 })],
    ])('401 with %s', async (_, token) => {
        const response = await get(token());
        expect(response.statusCode).toBe(401);
    });
});
