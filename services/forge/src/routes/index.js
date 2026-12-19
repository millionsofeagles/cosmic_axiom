import { Router } from 'express';
import customerRoutes from './customer.js';
import engagementRoutes from './engagement.js';
import healthRoutes from './health.js';
import scopeRoutes from './scope.js';
import testingParametersRoutes from './testingParameters.js';
import incidentRoutes from './incident.js';
import timelineRoutes from './timeline.js';
import iocRoutes from './ioc.js';
import affectedSystemRoutes from './affectedSystem.js';
import responseActionRoutes from './responseAction.js';
import evidenceRoutes from './evidence.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/customer', customerRoutes);
router.use('/engagement', engagementRoutes);
router.use('/scope', scopeRoutes);
router.use('/testing-parameters', testingParametersRoutes);
router.use('/incident', incidentRoutes);
router.use('/timeline', timelineRoutes);
router.use('/ioc', iocRoutes);
router.use('/affected-system', affectedSystemRoutes);
router.use('/response-action', responseActionRoutes);
router.use('/evidence', evidenceRoutes);

export default router;