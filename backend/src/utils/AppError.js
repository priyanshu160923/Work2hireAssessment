/**
 * Custom application error carrying an HTTP status code and machine-readable code
 * so API routes can return consistent, user-friendly error payloads.
 */
export class AppError extends Error {
  constructor(message, statusCode = 400, code = 'BAD_REQUEST') {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
  }
}
