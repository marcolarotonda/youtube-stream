import { NoTrackLoadedError } from '@/errors/playback.errors.js';
import { createPlaybackService } from '@/service/playback.service.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const VIDEO_ID = 'dQw4w9WgXcQ';
const T0 = new Date('2026-10-18T10:00:00.000Z');

const mockPlaybackEventsService = {
    emitChange: vi.fn(),
    onChange: vi.fn(),
};

let clock: Date;
let service: ReturnType<typeof createPlaybackService>;

function advance(seconds: number) {
    clock = new Date(clock.getTime() + seconds * 1000);
}

beforeEach(() => {
    vi.clearAllMocks();
    clock = T0;
    service = createPlaybackService(mockPlaybackEventsService, () => clock);
});

describe('retrieve', () => {
    it('starts stopped with no track', () => {
        expect(service.retrieve()).toEqual({
            videoId: null,
            status: 'stopped',
            positionSec: 0,
            updatedAt: T0.toISOString(),
        });
    });
});

describe('update', () => {
    it('load starts the track from the beginning', () => {
        advance(5);
        const state = service.update({ action: 'load', videoId: VIDEO_ID });
        expect(state).toEqual({
            videoId: VIDEO_ID,
            status: 'playing',
            positionSec: 0,
            updatedAt: clock.toISOString(),
        });
        expect(service.retrieve()).toEqual(state);
        expect(mockPlaybackEventsService.emitChange).toHaveBeenCalledWith(
            state,
        );
    });

    it('pause freezes the position reached while playing', () => {
        service.update({ action: 'load', videoId: VIDEO_ID });
        advance(42);
        const state = service.update({ action: 'pause' });
        expect(state).toMatchObject({ status: 'paused', positionSec: 42 });
    });

    it('pause on a paused track keeps the position', () => {
        service.update({ action: 'load', videoId: VIDEO_ID });
        advance(10);
        service.update({ action: 'pause' });
        advance(30);
        const state = service.update({ action: 'pause' });
        expect(state).toMatchObject({ status: 'paused', positionSec: 10 });
    });

    it('play resumes from the paused position', () => {
        service.update({ action: 'load', videoId: VIDEO_ID });
        advance(10);
        service.update({ action: 'pause' });
        advance(30);
        const state = service.update({ action: 'play' });
        expect(state).toEqual({
            videoId: VIDEO_ID,
            status: 'playing',
            positionSec: 10,
            updatedAt: clock.toISOString(),
        });
    });

    it('play on a playing track changes nothing and emits nothing', () => {
        const loaded = service.update({ action: 'load', videoId: VIDEO_ID });
        vi.clearAllMocks();
        advance(10);
        expect(service.update({ action: 'play' })).toEqual(loaded);
        expect(mockPlaybackEventsService.emitChange).not.toHaveBeenCalled();
    });

    it('seek moves the position and keeps the status', () => {
        service.update({ action: 'load', videoId: VIDEO_ID });
        service.update({ action: 'pause' });
        advance(3);
        const state = service.update({ action: 'seek', positionSec: 90 });
        expect(state).toEqual({
            videoId: VIDEO_ID,
            status: 'paused',
            positionSec: 90,
            updatedAt: clock.toISOString(),
        });
    });

    it('stop clears the track', () => {
        service.update({ action: 'load', videoId: VIDEO_ID });
        advance(7);
        const state = service.update({ action: 'stop' });
        expect(state).toEqual({
            videoId: null,
            status: 'stopped',
            positionSec: 0,
            updatedAt: clock.toISOString(),
        });
        expect(mockPlaybackEventsService.emitChange).toHaveBeenLastCalledWith(
            state,
        );
    });

    it.each([
        { action: 'play' },
        { action: 'pause' },
        { action: 'seek', positionSec: 10 },
    ] as const)('$action without a track throws', (command) => {
        expect(() => service.update(command)).toThrow(NoTrackLoadedError);
        expect(mockPlaybackEventsService.emitChange).not.toHaveBeenCalled();
    });
});
