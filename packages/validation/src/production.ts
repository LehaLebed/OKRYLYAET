import { z } from 'zod';

export const productionBoardQuery = z.object({
  query: z.string().trim().max(120).optional(),
  vehicle: z.string().trim().max(120).optional(),
  product: z.string().trim().max(160).optional(),
  stage: z.string().trim().max(80).optional(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).optional(),
  worker: z.string().trim().max(160).optional(),
});
