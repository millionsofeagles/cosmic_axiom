import { Router } from 'express';
import { generatePdfReport, generateBriefingReport, generateRoeReport, deleteFile, servePdfReportById, servePdfRoeById } from '../controllers/pdfController.js';
import healthRoutes from './health.js';
import { authenticateRequest } from '../middleware/authenticateRequest.js';

const router = Router();

router.use('/health', healthRoutes);
router.post('/generate', generatePdfReport);
router.post('/generate-briefing', generateBriefingReport);
router.post('/generate-roe', generateRoeReport);
router.get('/report/:id/pdf', authenticateRequest, servePdfReportById);
router.get('/roe/:id/pdf', authenticateRequest, servePdfRoeById);
router.delete('/files/:filename', authenticateRequest, deleteFile);

export default router;