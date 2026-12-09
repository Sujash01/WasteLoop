import multer from 'multer';
import { ZodError } from 'zod';

export function problem(status, message) {
  return Object.assign(new Error(message), { status });
}

const codes = {
  400: 'BAD_REQUEST', 401: 'UNAUTHORIZED', 403: 'FORBIDDEN', 404: 'NOT_FOUND',
  409: 'CONFLICT', 413: 'PAYLOAD_TOO_LARGE', 429: 'RATE_LIMITED',
  500: 'INTERNAL_ERROR', 503: 'UNAVAILABLE'
};

export function errorResponse(error, req, res, next) {
  if (res.headersSent) return next(error);
  let status = error.status ?? 500;
  let message = error.message;
  if (error instanceof ZodError) {
    const issue = error.issues[0];
    status = 400;
    message = issue.path.length ? issue.path.join('.') + ': ' + issue.message : issue.message;
  } else if (error instanceof multer.MulterError) {
    status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = status === 413 ? 'Photo must be 5 MB or smaller.' : 'Send a single photo and valid pickup fields.';
  } else if (error.code === 11000) {
    status = 409;
    message = 'A record already exists with these details.';
  } else if (status === 500) {
    console.error(req.id, error);
    message = 'An unexpected error occurred.';
  }
  res.status(status).json({ error: { code: codes[status] ?? 'REQUEST_FAILED', message } });
}
