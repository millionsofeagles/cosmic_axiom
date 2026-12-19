/**
 * Finding quality review.
 *
 * GET  /ai/qa/status  -- whether review can run here, for gating the UI.
 * POST /ai/qa/finding -- analyze one finding; the caller persists the result.
 */
import { Router } from 'express';
import { authenticateRequest } from '../middleware/authenticateRequest.js';
import { analyzeFinding, qaStatus } from '../services/qaService.js';

const router = Router();

router.get('/status', authenticateRequest, async (req, res) => {
    res.json(await qaStatus());
});

router.post('/finding', authenticateRequest, async (req, res) => {
    if (!(await qaStatus()).enabled) {
        return res.status(503).json({ error: 'Quality review needs a configured AI provider.' });
    }
    const { finding, engagement } = req.body ?? {};
    if (!finding || typeof finding !== 'object' || typeof finding.title !== 'string' || !finding.title.trim()) {
        return res.status(400).json({ error: 'finding (with a title) is required' });
    }
    try {
        const { result, model } = await analyzeFinding({ finding, engagement });
        res.json({ result, model, analyzedAt: new Date().toISOString() });
    } catch (err) {
        console.error('QA analysis failed:', err.message);
        if (err.code === 'refusal') {
            return res.status(422).json({ error: 'The model declined to review this finding. Re-running usually works; if not, trim raw exploit payloads from the write-up.' });
        }
        res.status(502).json({ error: 'Analysis failed' });
    }
});

export default router;
