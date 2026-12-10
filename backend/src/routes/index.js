import { Router } from 'express';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'Ujala Care CRM API',
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

export default router;
