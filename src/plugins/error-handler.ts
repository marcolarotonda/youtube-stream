import { AppError } from '@/errors/app.errors.js';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

export default fp(async (app: FastifyInstance) => {
    app.setErrorHandler((err, req, res) => {
        req.log.error(err);

        if (
            err instanceof Error &&
            'code' in err &&
            err.code === 'FST_ERR_VALIDATION'
        ) {
            return res.code(400).send({
                message: err.message,
            });
        } else if (err instanceof AppError) {
            res.code(err.status).send({ message: err.message });
        } else {
            res.code(500).send({ message: 'Internal server error' });
        }
    });
});
