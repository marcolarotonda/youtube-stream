import type { Services } from '@/types.js';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

export default fp(async (app: FastifyInstance, services: Services) => {
    app.decorate('healthService', services.healthService);
    app.decorate('playbackService', services.playbackService);
    app.decorate('playbackEventsService', services.playbackEventsService);
});
