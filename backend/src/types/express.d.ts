import type { RoleName } from '@prisma/client';

/** Authenticated principal attached to the request after JWT verification. */
export interface AuthPrincipal {
  id: string;
  role: RoleName;
  permissions: string[];
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      id?: string;
      user?: AuthPrincipal;
    }
  }
}

export {};
