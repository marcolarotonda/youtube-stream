import { NotImplementedError } from '@/errors/app.errors.js';

import type { PlaybackEventsService } from './playback-events.service.js';

export type PlaybackStatus = 'playing' | 'paused' | 'stopped';

export type PlaybackState = {
    videoId: string | null;
    status: PlaybackStatus;
    /** position at `updatedAt`; clients add the elapsed time while playing */
    positionSec: number;
    updatedAt: string;
};

export type PlaybackCommand =
    | { action: 'load'; videoId: string }
    | { action: 'play' }
    | { action: 'pause' }
    | { action: 'seek'; positionSec: number }
    | { action: 'stop' };

export function createPlaybackService(
    playbackEventsService: PlaybackEventsService,
) {
    return {
        retrieve: (): PlaybackState => {
            throw new NotImplementedError('retrieve playback');
        },
        update: (command: PlaybackCommand): PlaybackState => {
            throw new NotImplementedError('update playback');
        },
    };
}

export type PlaybackService = ReturnType<typeof createPlaybackService>;
