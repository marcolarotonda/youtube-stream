import healthRoutes from '@/routes/health.routes.js';
import type { FastifyInstance } from 'fastify';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { initApp } from '../utils/unit.test.utils.js';

let app: FastifyInstance;

const mockHealthService = {
    check: vi.fn(),
};

beforeAll(async () => {
    app = initApp({ healthService: mockHealthService }, healthRoutes);
    await app.ready();
});

beforeEach(async () => {
    vi.clearAllMocks();
});

describe('health', () => {
    it('200', async () => {
        mockHealthService.check.mockReturnValue({ status: 'ok' });
        const response = await app.inject({
            method: 'GET',
            url: '/health',
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ status: 'ok' });
        expect(mockHealthService.check).toHaveBeenCalledOnce();
    });
    it('500 when server error', async () => {
        mockHealthService.check.mockImplementation(() => {
            throw new Error();
        });
        const response = await app.inject({
            method: 'GET',
            url: '/health',
        });
        expect(response.statusCode).toBe(500);
        expect(response.json()).toEqual({ message: 'Internal server error' });
        expect(mockHealthService.check).toHaveBeenCalledOnce();
    });
});
