import { UnauthorizedOperationError } from '@/errors/app.errors.js';
import { DOCS_PREFIX } from '@/plugins/swagger.js';
import type { FastifyReply, FastifyRequest } from 'fastify';

/** Accepts only access tokens: what makes a token valid is configured in the jwt plugin. */
export const authenticate = async (
    req: FastifyRequest,
    res: FastifyReply,
): Promise<void> => {
    // public routes, and the Swagger UI (its routes are registered by the plugin)
    if (req.routeOptions.config.public || isDocsRoute(req)) {
        return;
    }
    try {
        await req.jwtVerify();
    } catch {
        return res.code(401).send();
    }
};

export const requireRole =
    (role: string, operation: string) =>
    async (req: FastifyRequest): Promise<void> => {
        if (!req.user.roles.includes(role)) {
            throw new UnauthorizedOperationError(operation, req.user.userId);
        }
    };

function isDocsRoute(req: FastifyRequest): boolean {
    const url = req.routeOptions.url;
    return url === DOCS_PREFIX || (url?.startsWith(`${DOCS_PREFIX}/`) ?? false);
}
