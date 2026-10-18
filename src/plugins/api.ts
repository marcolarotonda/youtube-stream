import healthRoutes from '@/routes/health.routes.js';
import playbackRoutes from '@/routes/playback.routes.js';
import type { FastifyInstance } from 'fastify';

export default async (app: FastifyInstance) => {
    app.register(healthRoutes);
    app.register(playbackRoutes);
};
