export class AppError extends Error {
    constructor(
        message: string,
        public readonly status: number,
    ) {
        super(message);
        this.name = 'AppError';
    }
}

export class UnauthorizedOperationError extends AppError {
    constructor(operation: string, userId: string) {
        super(`Unauthorized ${operation} for user ${userId}`, 403);
        this.name = 'UnauthorizedOperationError';
    }
}

export class NotImplementedError extends AppError {
    constructor(operation: string) {
        super(`Not implemented: ${operation}`, 501);
        this.name = 'NotImplementedError';
    }
}
