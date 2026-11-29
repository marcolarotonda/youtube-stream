import build from '@/app.js';
import type {
    Config,
    Container,
    PublicKeyResponse,
    Services,
} from '@/types.js';
import 'dotenv/config';

import { createDb } from './db/db.js';
import { createHealthService } from './service/health.service.js';
import { createPlaybackEventsService } from './service/playback-events.service.js';
import { createPlaybackService } from './service/playback.service.js';
import { registerGracefulShutdown } from './shutdown.js';

const start = async () => {
    const config = readConfig();
    const container = await buildContainer(config);
    const app = build(container, {
        logger: {
            level: 'info',
            transport: {
                target: 'pino-pretty',
            },
        },
    });
    app.addHook('onClose', async () => {
        await container.dbContainer.pool.end();
    });
    try {
        // HOST=0.0.0.0 in containers (compose.yaml); localhost otherwise, behind Nginx in production
        await app.listen({
            port: config.serverPort,
            host: process.env.HOST ?? 'localhost',
        });
    } catch (err) {
        app.log.error(err);
        process.exit(1);
    }
    registerGracefulShutdown(app);
};

await start();

function readConfig(): Config {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
        throw new Error('DATABASE_URL missing');
    }
    const apiPrefix = process.env.API_PREFIX;
    if (!apiPrefix) {
        throw new Error('API_PREFIX missing');
    }
    const frontendUrl = process.env.FRONTEND_URL;
    if (!frontendUrl) {
        throw new Error('FRONTEND_URL missing');
    }
    const authServiceUrl = process.env.AUTH_SERVICE_URL;
    if (!authServiceUrl) {
        throw new Error('AUTH_SERVICE_URL missing');
    }
    const serverPortString = process.env.SERVER_PORT;
    let serverPort;
    if (
        !serverPortString ||
        !Number.isInteger(Number.parseInt(serverPortString))
    ) {
        serverPort = 3000;
    } else {
        serverPort = Number.parseInt(serverPortString);
    }
    return {
        databaseUrl,
        apiPrefix,
        frontendUrl,
        authServiceUrl,
        serverPort,
    };
}

async function buildContainer(config: Config): Promise<Container> {
    const jwtPublicKey = await getAuthPublicKey(config.authServiceUrl);
    const dbContainer = createDb(config.databaseUrl);
    const services = createServices();
    return {
        apiPrefix: config.apiPrefix,
        dbContainer: dbContainer,
        services: services,
        frontendUrl: config.frontendUrl,
        authServiceUrl: config.authServiceUrl,
        jwtPublicKey: jwtPublicKey,
    };
}

function createServices(): Services {
    const healthService = createHealthService();
    const playbackEventsService = createPlaybackEventsService();
    const playbackService = createPlaybackService(playbackEventsService);
    return {
        healthService,
        playbackService,
        playbackEventsService,
    };
}

async function getAuthPublicKey(authServiceUrl: string): Promise<string> {
    const res = await fetch(`${authServiceUrl}/public-key`);
    if (!res.ok) {
        throw new Error(
            `Failed to fetch public key: ${res.status} ${res.statusText}`,
        );
    }
    const json = (await res.json()) as PublicKeyResponse;
    const jwtPublicKey = json.publicKey;
    return jwtPublicKey;
}
