import type { Request, Response } from 'express';
import { investmentService } from './investment.service.js';
import { ok } from '../../core/http.js';
import { audit } from '../../services/audit.service.js';

export const investmentController = {
  async listPlans(_req: Request, res: Response) {
    return ok(res, await investmentService.listPlans());
  },

  async myInvestments(req: Request, res: Response) {
    return ok(res, await investmentService.myInvestments(req.user!.id));
  },

  async purchase(req: Request, res: Response) {
    const result = await investmentService.purchase(req.user!.id, req.body.planId);
    await audit({
      actorId: req.user!.id,
      action: 'investment.purchase',
      resourceType: 'UserInvestment',
      resourceId: result.id,
      req,
    });
    return ok(res, result, 201);
  },
};
