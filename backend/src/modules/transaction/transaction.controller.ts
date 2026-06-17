import type { Request, Response } from 'express';
import { transactionService } from './transaction.service.js';
import { ok, paginated } from '../../core/http.js';
import { audit } from '../../services/audit.service.js';
import type { PaymentChannel } from '@prisma/client';

export const transactionController = {
  async depositInfo(req: Request, res: Response) {
    const channel = req.query.channel as PaymentChannel;
    return ok(res, await transactionService.getDepositInfo(channel));
  },

  async createDeposit(req: Request, res: Response) {
    const result = await transactionService.createDeposit(req.user!.id, req.body);
    await audit({ actorId: req.user!.id, action: 'tx.deposit.create', resourceId: result.id, req });
    return ok(res, result, 201);
  },

  async createWithdrawal(req: Request, res: Response) {
    const result = await transactionService.createWithdrawal(req.user!.id, req.body);
    await audit({ actorId: req.user!.id, action: 'tx.withdrawal.create', resourceId: result.id, req });
    return ok(res, result, 201);
  },

  async history(req: Request, res: Response) {
    const { type, limit, offset } = req.query as unknown as {
      type?: 'DEPOSIT' | 'WITHDRAWAL';
      limit: number;
      offset: number;
    };
    const { items, total } = await transactionService.listMine(req.user!.id, { type, limit, offset });
    return paginated(res, items, total, limit, offset);
  },

  // --- Admin ---
  async approve(req: Request, res: Response) {
    const result = await transactionService.approve(req.params.id, req.user!.id);
    await audit({ actorId: req.user!.id, action: 'tx.approve', resourceId: req.params.id, req });
    return ok(res, result);
  },

  async reject(req: Request, res: Response) {
    const result = await transactionService.reject(req.params.id, req.user!.id, req.body.notes);
    await audit({ actorId: req.user!.id, action: 'tx.reject', resourceId: req.params.id, req });
    return ok(res, result);
  },
};
