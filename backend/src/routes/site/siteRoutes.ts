import { Router } from 'express';
import { publicSiteStatus } from '../../controllers/institution/siteController';

const router = Router();

router.get('/status', publicSiteStatus);

export default router;
