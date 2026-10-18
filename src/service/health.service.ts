export function createHealthService() {
    return {
        check: (): { status: 'ok' } => {
            return { status: 'ok' };
        },
    };
}

export type HealthService = ReturnType<typeof createHealthService>;
