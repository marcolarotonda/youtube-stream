import errorHandler from '@/plugins/error-handler.js';
import type { JwtUser } from '@/types/fastify-jwt.js';
import Fastify, { type FastifyPluginAsync } from 'fastify';

export const defaultUser: JwtUser = {
    userId: 'userId',
    email: 'test@email.com',
    roles: ['user'],
};

export function initApp(
    decorators: Record<string, unknown>,
    route: FastifyPluginAsync,
    user: JwtUser = defaultUser,
) {
    const app = Fastify();
    app.decorateRequest('user', {
        getter() {
            return user;
        },
    });
    for (const [name, decorator] of Object.entries(decorators)) {
        app.decorate(name, decorator);
    }
    app.register(errorHandler);
    app.register(route);
    return app;
}
