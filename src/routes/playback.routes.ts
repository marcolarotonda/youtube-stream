import { requireRole } from '@/hooks/auth.hooks.js';
import type { PlaybackState } from '@/service/playback.service.js';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance } from 'fastify';
import type { OutgoingHttpHeaders, ServerResponse } from 'node:http';

import {
    getPlaybackSchema,
    putPlaybackSchema,
} from './schema/playback.schema.js';

/** auth-server role allowed to control the music; listening only requires authentication */
export const STREAM_CONTROL_ROLE = 'youtube-stream-control';

type StreamClient = (state: PlaybackState) => void;

const playbackRoutes = async (app: FastifyInstance) => {
    const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

    typedApp.get('/playback', getPlaybackSchema, async (_req, res) => {
        res.send(typedApp.playbackService.retrieve());
    });

    typedApp.put(
        '/playback',
        {
            ...putPlaybackSchema,
            preHandler: requireRole(STREAM_CONTROL_ROLE, 'playback update'),
        },
        async (req, res) => {
            res.send(typedApp.playbackService.update(req.body));
        },
    );

    const streamClients = new Set<StreamClient>();
    const openStreams = new Set<ServerResponse>();

    // close() waits for every open connection and an SSE response never ends
    // by itself: end the streams first (clients reconnect on their own)
    typedApp.addHook('preClose', async () => {
        for (const stream of openStreams) {
            stream.end();
        }
    });

    typedApp.playbackEventsService.onChange((state) => {
        for (const send of streamClients) {
            send(state);
        }
    });

    typedApp.get(
        '/playback/stream',
        { schema: { hide: true } },
        async (req, reply) => {
            reply.hijack();
            const headers = {
                ...reply.getHeaders(),
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-store',
                Connection: 'keep-alive',
                'X-Accel-Buffering': 'no',
            } as OutgoingHttpHeaders;
            reply.raw.writeHead(200, headers);

            const send: StreamClient = (state) => {
                // guards a client-disconnect race that can't be reproduced deterministically in tests
                /* v8 ignore next 3 */
                if (reply.raw.writableEnded || reply.raw.destroyed) {
                    return;
                }
                reply.raw.write(`data: ${JSON.stringify(state)}\n\n`);
            };

            send(typedApp.playbackService.retrieve());
            streamClients.add(send);
            openStreams.add(reply.raw);

            const heartbeat = setInterval(() => {
                // guards a client-disconnect race that can't be reproduced deterministically in tests
                /* v8 ignore next 3 */
                if (reply.raw.writableEnded || reply.raw.destroyed) {
                    return;
                }
                reply.raw.write(': heartbeat\n\n');
            }, 20000);

            req.raw.on('close', () => {
                clearInterval(heartbeat);
                streamClients.delete(send);
                openStreams.delete(reply.raw);
            });
        },
    );
};

export default playbackRoutes;
