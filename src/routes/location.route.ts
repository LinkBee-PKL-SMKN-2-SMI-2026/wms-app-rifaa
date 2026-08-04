import { Router } from 'express';
import {
  CreateLocationSchema,
  GetAllLocationSchema,
  GetLocationByIdSchema,
  UpdateLocationSchema,
  DeleteLocationSchema,
} from '../validations/location.validation';
import {
  createLocation,
  getAllLocations,
  getLocationById,
  updateLocation,
  deleteLocation,
} from '../controllers/location.controller';
import { validate } from '../middlewares/validate.middleware';
import { authenticate } from '../middlewares/authenticate.middleware';
import { authorize } from '../middlewares/authorize.middleware';
import { AppError } from '../utils/AppError';

const router = Router();

router.get('/', authenticate, validate(GetAllLocationSchema), getAllLocations);
router.post('/', authenticate, authorize('ADMIN'), validate(CreateLocationSchema), createLocation);
router.get('/:id', authenticate, validate(GetLocationByIdSchema), getLocationById);
router.put(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate(UpdateLocationSchema),
  updateLocation,
);
router.delete(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate(DeleteLocationSchema),
  deleteLocation,
);

router.all('/*path', (req, res, next) => {
  next(new AppError(`Method ${req.method} tidak diizinkan di endpoint ini`, 405));
});

export default router;
