import { NotImplementedError } from '@/errors/app.errors.js';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance } from 'fastify';

import {
    getPlaybackSchema,
    putPlaybackSchema,
} from './schema/playback.schema.js';

const playbackRoutes = async (app: FastifyInstance) => {
    const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

    typedApp.get('/playback', getPlaybackSchema, async (_req, res) => {
        res.send(typedApp.playbackService.retrieve());
    });

    // TODO: restrict to the GM role
    typedApp.put('/playback', putPlaybackSchema, async (req, res) => {
        res.send(typedApp.playbackService.update(req.body));
    });

    // TODO: SSE stream fed by playbackEventsService, as in lut-be's /initiative/stream
    typedApp.get('/playback/stream', { schema: { hide: true } }, async () => {
        throw new NotImplementedError('playback stream');
    });
};

export default playbackRoutes;
