import { Request, Response, NextFunction } from 'express';

export const errorHandler = (
  err: Error & { statusCode?: number; code?: number },
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error('Error:', err.message);

  if (err.name === 'ValidationError') {
    res.status(400).json({ success: false, error: 'Validation error', details: err.message });
    return;
  }

  if (err.name === 'CastError') {
    res.status(400).json({ success: false, error: 'Invalid ID format' });
    return;
  }

  if (err.code === 11000) {
    res.status(409).json({ success: false, error: 'Duplicate entry' });
    return;
  }

  if (err.name === 'MulterError') {
    res.status(400).json({ success: false, error: err.message });
    return;
  }

  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' 
    ? 'An unexpected error occurred' 
    : err.message;

  res.status(statusCode).json({ success: false, error: message });
};
