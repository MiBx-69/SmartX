import type { NextFunction, Request, Response } from 'express';

/** Standard success envelope. */
export function ok<T>(res: Response, data: T, status = 200): Response {
  return res.status(status).json({ success: true, data });
}

/** Paginated success envelope. */
export function paginated<T>(
  res: Response,
  items: T[],
  total: number,
  limit: number,
  offset: number,
): Response {
  return res.status(200).json({
    success: true,
    data: items,
    meta: { total, limit, offset, hasMore: offset + items.length < total },
  });
}

/** Wraps async route handlers so thrown errors reach the error middleware. */
export function asyncHandler<
  T extends (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
>(fn: T) {
  return (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res, next).catch(next);
  };
}
