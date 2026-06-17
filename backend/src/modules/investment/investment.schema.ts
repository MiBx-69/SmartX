import { z } from 'zod';

export const purchaseSchema = z.object({
  planId: z.string().uuid('Invalid plan id'),
});

export type PurchaseInput = z.infer<typeof purchaseSchema>;
