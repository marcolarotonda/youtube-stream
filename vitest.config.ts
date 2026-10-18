import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'node',

        globals: true,

        coverage: {
            reportOnFailure: true,

            provider: 'v8',

            reporter: ['text', 'html', 'lcov'],

            include: ['src/**/*.ts'],

            exclude: [
                'src/**/*.test.ts',
                'src/**/types.ts',
                'src/**/*.d.ts',
                'src/server.ts',
            ],
        },
    },
    resolve: {
        alias: {
            '@': path.resolve(import.meta.dirname, './src/'),
        },
    },
});
