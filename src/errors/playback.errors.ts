import { AppError } from './app.errors.js';

export class NoTrackLoadedError extends AppError {
    constructor(action: string) {
        super(`Cannot ${action}: no track loaded`, 409);
        this.name = 'NoTrackLoadedError';
    }
}
