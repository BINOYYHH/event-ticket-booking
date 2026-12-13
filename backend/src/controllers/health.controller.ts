import { Request, Response } from 'express';

/**
 * Responds with the current API health status.
 */
export const getHealthStatus = (_req: Request, res: Response): void => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
};
