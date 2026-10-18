import type { PlaybackState } from './playback.service.js';

export function createPlaybackEventsService() {
    let listener: ((state: PlaybackState) => void) | undefined;

    return {
        emitChange: (state: PlaybackState): void => {
            listener?.(state);
        },
        onChange: (fn: (state: PlaybackState) => void): void => {
            listener = fn;
        },
    };
}

export type PlaybackEventsService = ReturnType<
    typeof createPlaybackEventsService
>;
