import { Router } from 'express';
import {
  CreateProductSchema,
  GetAllProductSchema,
  GetProductByIdSchema,
  UpdateProductSchema,
  DeleteProductSchema,
} from '../validations/product.validation';
import {
  createProduct,
  getAllProducts,
  getProductById,
  getProductStock,
  updateProduct,
  deleteProduct,
} from '../controllers/product.controller';
import { validate } from '../middlewares/validate.middleware';
import { authenticate } from '../middlewares/authenticate.middleware';
import { authorize } from '../middlewares/authorize.middleware';
import { AppError } from '../utils/AppError';

const router = Router();

router.get('/', authenticate, validate(GetAllProductSchema), getAllProducts);
router.post('/', authenticate, authorize('ADMIN'), validate(CreateProductSchema), createProduct);
router.get('/:id', authenticate, validate(GetProductByIdSchema), getProductById);
router.get('/:id/stock', authenticate, validate(GetProductByIdSchema), getProductStock);
router.put('/:id', authenticate, authorize('ADMIN'), validate(UpdateProductSchema), updateProduct);
router.delete(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate(DeleteProductSchema),
  deleteProduct,
);

router.all('/*path', (req, res, next) => {
  next(new AppError(`Method ${req.method} tidak diizinkan di endpoint ini`, 405));
});

export default router;
