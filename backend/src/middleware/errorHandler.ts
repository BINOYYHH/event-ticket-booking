
import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export const notFoundHandler = (_req: Request, res: Response): void => {
  res.status(404).json({
    status: 'error',
    message: 'Route not found',
  });
};

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  console.error('Backend Error:', err);

  if (err instanceof ZodError) {
    res.status(400).json({
      status: 'error',
      message: err.issues[0]?.message ?? 'Invalid request data',
    });
    return;
  }

  const statusCode =
    'statusCode' in err && typeof err.statusCode === 'number'
      ? err.statusCode
      : 500;

  res.status(statusCode).json({
    status: 'error',
    message: statusCode === 500 ? 'Internal server error' : err.message,
  });
};
