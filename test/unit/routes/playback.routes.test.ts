import { NoTrackLoadedError } from '@/errors/playback.errors.js';
import playbackRoutes, {
    STREAM_CONTROL_ROLE,
} from '@/routes/playback.routes.js';
import type { PlaybackState } from '@/service/playback.service.js';
import type { FastifyInstance } from 'fastify';
import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { defaultUser, initApp } from '../utils/unit.test.utils.js';

const VIDEO_ID = 'dQw4w9WgXcQ';

const stopped: PlaybackState = {
    videoId: null,
    status: 'stopped',
    positionSec: 0,
    updatedAt: '2026-10-18T10:00:00.000Z',
};

const playing: PlaybackState = {
    videoId: VIDEO_ID,
    status: 'playing',
    positionSec: 0,
    updatedAt: '2026-10-18T10:00:05.000Z',
};

const mockPlaybackService = {
    retrieve: vi.fn(),
    update: vi.fn(),
};

const mockPlaybackEventsService = {
    emitChange: vi.fn(),
    onChange: vi.fn(),
};

const decorators = {
    playbackService: mockPlaybackService,
    playbackEventsService: mockPlaybackEventsService,
};

let app: FastifyInstance;
let playerApp: FastifyInstance;
let broadcastChange: (state: PlaybackState) => void;

beforeAll(async () => {
    app = initApp(decorators, playbackRoutes, {
        ...defaultUser,
        roles: ['user', STREAM_CONTROL_ROLE],
    });
    await app.ready();

    // captured before the first `beforeEach` clears the mocks: the route
    // plugin registers this listener once, at startup, not per request.
    broadcastChange = mockPlaybackEventsService.onChange.mock.calls[0]![0];

    playerApp = initApp(decorators, playbackRoutes);
    await playerApp.ready();
});

afterAll(async () => {
    await playerApp.close();
});

beforeEach(() => {
    vi.clearAllMocks();
});

describe('get /playback', () => {
    it('200', async () => {
        mockPlaybackService.retrieve.mockReturnValue(playing);
        const response = await app.inject({ method: 'GET', url: '/playback' });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual(playing);
    });

    it('200 for a user without the control role', async () => {
        mockPlaybackService.retrieve.mockReturnValue(stopped);
        const response = await playerApp.inject({
            method: 'GET',
            url: '/playback',
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual(stopped);
    });
});

describe('put /playback', () => {
    it('200', async () => {
        mockPlaybackService.update.mockReturnValue(playing);
        const response = await app.inject({
            method: 'PUT',
            url: '/playback',
            payload: { action: 'load', videoId: VIDEO_ID },
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual(playing);
        expect(mockPlaybackService.update).toHaveBeenCalledWith({
            action: 'load',
            videoId: VIDEO_ID,
        });
    });

    it('403 for a user without the control role', async () => {
        const response = await playerApp.inject({
            method: 'PUT',
            url: '/playback',
            payload: { action: 'stop' },
        });
        expect(response.statusCode).toBe(403);
        expect(mockPlaybackService.update).not.toHaveBeenCalled();
    });

    it.each([
        { action: 'load' },
        { action: 'load', videoId: 'not-a-video-id' },
        { action: 'seek' },
        { action: 'seek', positionSec: -1 },
        { action: 'rewind' },
    ])('400 for invalid command %o', async (payload) => {
        const response = await app.inject({
            method: 'PUT',
            url: '/playback',
            payload,
        });
        expect(response.statusCode).toBe(400);
        expect(mockPlaybackService.update).not.toHaveBeenCalled();
    });

    it('409 when no track is loaded', async () => {
        mockPlaybackService.update.mockImplementation(() => {
            throw new NoTrackLoadedError('play');
        });
        const response = await app.inject({
            method: 'PUT',
            url: '/playback',
            payload: { action: 'play' },
        });
        expect(response.statusCode).toBe(409);
        expect(response.json()).toEqual({
            message: 'Cannot play: no track loaded',
        });
    });
});

describe('get /playback/stream', () => {
    let baseUrl: string;

    beforeAll(async () => {
        await app.listen({ port: 0 });
        const address = app.server.address();
        const port = typeof address === 'object' && address ? address.port : 0;
        baseUrl = `http://127.0.0.1:${port}`;
    });

    afterAll(async () => {
        await app.close();
    });

    it('sends the current state on connect', async () => {
        mockPlaybackService.retrieve.mockReturnValue(playing);

        const controller = new AbortController();
        const response = await fetch(`${baseUrl}/playback/stream`, {
            signal: controller.signal,
        });
        const reader = response.body!.getReader();
        const { value } = await reader.read();
        controller.abort();

        expect(response.headers.get('content-type')).toBe('text/event-stream');
        expect(Buffer.from(value!).toString('utf-8')).toContain(
            `data: ${JSON.stringify(playing)}`,
        );
    });

    it('pushes the new state to connected clients on change', async () => {
        mockPlaybackService.retrieve.mockReturnValue(stopped);

        const controller = new AbortController();
        const response = await fetch(`${baseUrl}/playback/stream`, {
            signal: controller.signal,
        });
        const reader = response.body!.getReader();
        await reader.read(); // consume the initial state

        broadcastChange(playing);

        const { value } = await reader.read();
        controller.abort();

        expect(Buffer.from(value!).toString('utf-8')).toContain(
            `data: ${JSON.stringify(playing)}`,
        );
    });

    it('sends a heartbeat comment to keep the connection alive', async () => {
        mockPlaybackService.retrieve.mockReturnValue(stopped);
        vi.useFakeTimers({ shouldAdvanceTime: true });

        try {
            const controller = new AbortController();
            const response = await fetch(`${baseUrl}/playback/stream`, {
                signal: controller.signal,
            });
            const reader = response.body!.getReader();
            await reader.read(); // consume the initial state

            const heartbeat = reader.read();
            await vi.advanceTimersByTimeAsync(20000);
            const { value } = await heartbeat;
            controller.abort();

            expect(Buffer.from(value!).toString('utf-8')).toContain(
                ': heartbeat',
            );
        } finally {
            vi.useRealTimers();
        }
    });
});

describe('closing the app with an open /playback/stream', () => {
    it('ends the stream so close() does not wait for the client', async () => {
        const closingApp = initApp(decorators, playbackRoutes);
        await closingApp.listen({ port: 0 });
        const address = closingApp.server.address();
        const port = typeof address === 'object' && address ? address.port : 0;
        mockPlaybackService.retrieve.mockReturnValue(stopped);

        const response = await fetch(
            `http://127.0.0.1:${port}/playback/stream`,
        );
        const reader = response.body!.getReader();
        await reader.read(); // consume the initial state

        const closed = closingApp.close().then(() => 'closed');
        const timeout = new Promise((resolve) =>
            setTimeout(() => resolve('timeout'), 2000),
        );

        expect(await Promise.race([closed, timeout])).toBe('closed');
        expect((await reader.read()).done).toBe(true);
    });
});
