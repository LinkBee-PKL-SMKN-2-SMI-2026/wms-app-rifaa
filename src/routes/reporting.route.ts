import { Router } from 'express';
import { validate } from '../middlewares/validate.middleware';
import { GetSummarySchema, GetLowStockSchema } from '../validations/reporting.validation';
import { getSummary, getLowStock } from '../controllers/reporting.controller';
import { authenticate } from '../middlewares/authenticate.middleware';
import { AppError } from '../utils/AppError';

const router = Router();

router.get('/summary', authenticate, validate(GetSummarySchema), getSummary);
router.get('/low-stock', authenticate, validate(GetLowStockSchema), getLowStock);

router.all('/*path', (req, res, next) => {
  next(new AppError(`Method ${req.method} tidak diizinkan di endpoint ini`, 405));
});

export default router;
