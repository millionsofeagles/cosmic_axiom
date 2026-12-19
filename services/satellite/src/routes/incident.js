import axios from "axios";
import dotenv from "dotenv";
import express from "express";
import { authenticateRequest } from "../middleware/authenticateRequest.js";

dotenv.config();

const router = express.Router();
const FORGE_URL = process.env.FORGE_URL;

// GET /incident/:engagementId
router.get("/:engagementId", authenticateRequest, async (req, res) => {
    try {
        const response = await axios.get(`${FORGE_URL}/incident/${req.params.engagementId}`, {
            headers: { Authorization: req.headers.authorization },
        });
        res.json(response.data);
    } catch (error) {
        console.error("Error fetching incident:", error.response?.data || error.message);
        if (error.response) {
            res.status(error.response.status).json(error.response.data);
        } else {
            res.status(500).json({ error: "Failed to fetch incident" });
        }
    }
});

// POST /incident
router.post("/", authenticateRequest, async (req, res) => {
    try {
        const response = await axios.post(`${FORGE_URL}/incident`, req.body, {
            headers: { Authorization: req.headers.authorization },
        });
        res.status(201).json(response.data);
    } catch (error) {
        console.error("Error creating incident:", error.response?.data || error.message);
        if (error.response) {
            res.status(error.response.status).json(error.response.data);
        } else {
            res.status(500).json({ error: "Failed to create incident" });
        }
    }
});

// PUT /incident/:engagementId
router.put("/:engagementId", authenticateRequest, async (req, res) => {
    try {
        const response = await axios.put(`${FORGE_URL}/incident/${req.params.engagementId}`, req.body, {
            headers: { Authorization: req.headers.authorization },
        });
        res.json(response.data);
    } catch (error) {
        console.error("Error updating incident:", error.response?.data || error.message);
        if (error.response) {
            res.status(error.response.status).json(error.response.data);
        } else {
            res.status(500).json({ error: "Failed to update incident" });
        }
    }
});

// PATCH /incident/:engagementId/phase
router.patch("/:engagementId/phase", authenticateRequest, async (req, res) => {
    try {
        const response = await axios.patch(`${FORGE_URL}/incident/${req.params.engagementId}/phase`, req.body, {
            headers: { Authorization: req.headers.authorization },
        });
        res.json(response.data);
    } catch (error) {
        console.error("Error updating incident phase:", error.response?.data || error.message);
        if (error.response) {
            res.status(error.response.status).json(error.response.data);
        } else {
            res.status(500).json({ error: "Failed to update incident phase" });
        }
    }
});

// DELETE /incident/:engagementId
router.delete("/:engagementId", authenticateRequest, async (req, res) => {
    try {
        const response = await axios.delete(`${FORGE_URL}/incident/${req.params.engagementId}`, {
            headers: { Authorization: req.headers.authorization },
        });
        res.json(response.data);
    } catch (error) {
        console.error("Error deleting incident:", error.response?.data || error.message);
        if (error.response) {
            res.status(error.response.status).json(error.response.data);
        } else {
            res.status(500).json({ error: "Failed to delete incident" });
        }
    }
});

export default router;
