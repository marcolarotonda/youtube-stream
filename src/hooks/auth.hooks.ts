import { UnauthorizedOperationError } from '@/errors/app.errors.js';
import type { FastifyReply, FastifyRequest } from 'fastify';

export const authenticate = async (
    req: FastifyRequest,
    res: FastifyReply,
): Promise<void> => {
    if (req.routeOptions.config.public) {
        return;
    }
    try {
        await req.jwtVerify();
    } catch {
        res.code(401).send();
    }
};

export const requireRole =
    (role: string, operation: string) =>
    async (req: FastifyRequest): Promise<void> => {
        if (!req.user.roles.includes(role)) {
            throw new UnauthorizedOperationError(operation, req.user.userId);
        }
    };
