import { NoTrackLoadedError } from '@/errors/playback.errors.js';

import type { PlaybackEventsService } from './playback-events.service.js';

export type PlaybackStatus = 'playing' | 'paused' | 'stopped';

/** `status` is 'stopped' exactly when `videoId` is null. */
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

/** Keeps the single global playback state in memory: the app has only one active session. */
export function createPlaybackService(
    playbackEventsService: PlaybackEventsService,
    now: () => Date = () => new Date(),
) {
    let state: PlaybackState = stoppedState(now());

    const currentPositionSec = (at: Date): number => {
        if (state.status !== 'playing') {
            return state.positionSec;
        }
        const elapsedSec =
            (at.getTime() - new Date(state.updatedAt).getTime()) / 1000;
        return state.positionSec + elapsedSec;
    };

    const nextState = (command: PlaybackCommand, at: Date): PlaybackState => {
        const updatedAt = at.toISOString();
        if (command.action === 'load') {
            return {
                videoId: command.videoId,
                status: 'playing',
                positionSec: 0,
                updatedAt,
            };
        }
        if (command.action === 'stop') {
            return stoppedState(at);
        }
        if (state.videoId === null) {
            throw new NoTrackLoadedError(command.action);
        }
        switch (command.action) {
            case 'play':
                return { ...state, status: 'playing', updatedAt };
            case 'pause':
                return {
                    ...state,
                    status: 'paused',
                    positionSec: currentPositionSec(at),
                    updatedAt,
                };
            case 'seek':
                return {
                    ...state,
                    positionSec: command.positionSec,
                    updatedAt,
                };
        }
    };

    return {
        retrieve: (): PlaybackState => {
            return state;
        },
        update: (command: PlaybackCommand): PlaybackState => {
            const at = now();
            // play on a playing track would reset updatedAt and lose the elapsed time
            if (command.action === 'play' && state.status === 'playing') {
                return state;
            }
            state = nextState(command, at);
            playbackEventsService.emitChange(state);
            return state;
        },
    };
}

function stoppedState(at: Date): PlaybackState {
    return {
        videoId: null,
        status: 'stopped',
        positionSec: 0,
        updatedAt: at.toISOString(),
    };
}

export type PlaybackService = ReturnType<typeof createPlaybackService>;
