import { Type } from 'typebox';

export const getHealthSchema = {
    config: { public: true },
    schema: {
        response: {
            200: Type.Object({
                status: Type.Literal('ok'),
            }),
        },
    },
};
