import { Type } from 'typebox';

import { MessageSchema } from './common.schema.js';

// same format accepted by the frontend's parseYouTubeVideoId
const VideoIdSchema = Type.String({ pattern: '^[\\w-]{11}$' });

const PlaybackStateSchema = Type.Object({
    videoId: Type.Union([VideoIdSchema, Type.Null()]),
    status: Type.Union([
        Type.Literal('playing'),
        Type.Literal('paused'),
        Type.Literal('stopped'),
    ]),
    positionSec: Type.Number({ minimum: 0 }),
    updatedAt: Type.String({ format: 'date-time' }),
});

const PlaybackCommandSchema = Type.Union([
    Type.Object({ action: Type.Literal('load'), videoId: VideoIdSchema }),
    Type.Object({ action: Type.Literal('play') }),
    Type.Object({ action: Type.Literal('pause') }),
    Type.Object({
        action: Type.Literal('seek'),
        positionSec: Type.Number({ minimum: 0 }),
    }),
    Type.Object({ action: Type.Literal('stop') }),
]);

export const getPlaybackSchema = {
    schema: {
        response: {
            200: PlaybackStateSchema,
        },
    },
};

export const putPlaybackSchema = {
    schema: {
        body: PlaybackCommandSchema,
        response: {
            200: PlaybackStateSchema,
            403: MessageSchema,
            409: MessageSchema,
        },
    },
};
