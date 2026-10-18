import type { HealthService } from '@/service/health.service.ts';
import type { PlaybackEventsService } from '@/service/playback-events.service.ts';
import type { PlaybackService } from '@/service/playback.service.ts';

declare module 'fastify' {
    interface FastifyInstance {
        jwtPublicKey: string;
        healthService: HealthService;
        playbackService: PlaybackService;
        playbackEventsService: PlaybackEventsService;
    }

    interface FastifyContextConfig {
        public?: boolean;
    }
}
