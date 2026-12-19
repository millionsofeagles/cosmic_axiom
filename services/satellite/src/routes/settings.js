import axios from "axios";
import dotenv from "dotenv";
import express from "express";
import { authenticateRequest } from "../middleware/authenticateRequest.js";

dotenv.config();

const router = express.Router();
const SINGULARITY_URL = process.env.SINGULARITY_URL;

// Platform settings, passed through to Singularity (which enforces the
// admin-only write rule itself).
router.get("/:key", authenticateRequest, async (req, res) => {
    try {
        const response = await axios.get(`${SINGULARITY_URL}/settings/${req.params.key}`, {
            headers: { Authorization: req.headers.authorization },
        });
        res.json(response.data);
    } catch (error) {
        res.status(error.response?.status || 502).json(error.response?.data || { error: "Settings unavailable" });
    }
});

router.put("/:key", authenticateRequest, async (req, res) => {
    try {
        const response = await axios.put(`${SINGULARITY_URL}/settings/${req.params.key}`, req.body, {
            headers: { Authorization: req.headers.authorization },
        });
        res.json(response.data);
    } catch (error) {
        res.status(error.response?.status || 502).json(error.response?.data || { error: "Settings unavailable" });
    }
});

export default router;
