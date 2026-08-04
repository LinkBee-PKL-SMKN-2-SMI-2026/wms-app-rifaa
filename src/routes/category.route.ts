import { Router } from 'express';
import {
  CreateCategorySchema,
  GetAllCategorySchema,
  GetCategoryByIdSchema,
  UpdateCategorySchema,
  DeleteCategorySchema,
} from '../validations/category.validation';
import {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from '../controllers/category.controller';
import { validate } from '../middlewares/validate.middleware';
import { authenticate } from '../middlewares/authenticate.middleware';
import { authorize } from '../middlewares/authorize.middleware';
import { AppError } from '../utils/AppError';

const router = Router();

router.get('/', authenticate, validate(GetAllCategorySchema), getAllCategories);
router.post('/', authenticate, authorize('ADMIN'), validate(CreateCategorySchema), createCategory);
router.get('/:id', authenticate, validate(GetCategoryByIdSchema), getCategoryById);
router.put(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate(UpdateCategorySchema),
  updateCategory,
);
router.delete(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate(DeleteCategorySchema),
  deleteCategory,
);

router.all('/*path', (req, res, next) => {
  next(new AppError(`Method ${req.method} tidak diizinkan di endpoint ini`, 405));
});

export default router;
