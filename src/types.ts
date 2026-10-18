import type { DbContainer } from './db/db.js';
import type { HealthService } from './service/health.service.js';
import type { PlaybackEventsService } from './service/playback-events.service.js';
import type { PlaybackService } from './service/playback.service.js';

export type Config = {
    databaseUrl: string;
    apiPrefix: string;
    frontendUrl: string;
    authServiceUrl: string;
    serverPort: number;
};

export type Container = {
    apiPrefix: string;
    dbContainer: DbContainer;
    services: Services;
    frontendUrl: string;
    authServiceUrl: string;
    jwtPublicKey: string;
};

export type PublicKeyResponse = {
    publicKey: string;
};

export type Services = {
    healthService: HealthService;
    playbackService: PlaybackService;
    playbackEventsService: PlaybackEventsService;
};
