import '@fastify/jwt';

/** Claims of an access token signed by auth-server: the jwt plugin requires all of them. */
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
