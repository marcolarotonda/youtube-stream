import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance } from 'fastify';

import { getHealthSchema } from './schema/health.schema.js';

const healthRoutes = async (app: FastifyInstance) => {
    const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

    typedApp.get('/health', getHealthSchema, async (_req, res) => {
        res.send(typedApp.healthService.check());
    });
};

export default healthRoutes;
