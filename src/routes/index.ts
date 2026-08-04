import { Router } from 'express';
import auth from './auth.route';
import category from './category.route';
import location from './location.route';

const router = Router();

router.use('/auth', auth);
router.use('/categories', category);
router.use('/locations', location);

export default router;
