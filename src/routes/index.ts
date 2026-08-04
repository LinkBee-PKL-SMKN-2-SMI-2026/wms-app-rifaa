import { Router } from 'express';
import auth from './auth.route';
import category from './category.route';

const router = Router();

router.use('/auth', auth);
router.use('/categories', category);

export default router;
