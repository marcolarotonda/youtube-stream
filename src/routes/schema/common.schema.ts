import { Type } from 'typebox';

export const MessageSchema = Type.Object({
    message: Type.String({}),
});
