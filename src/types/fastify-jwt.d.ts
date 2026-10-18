import '@fastify/jwt';

export type JwtUser = {
    userId: string;
    email: string;
    roles: string[];
};

declare module '@fastify/jwt' {
    interface FastifyJWT {
        user: JwtUser;
    }
}
