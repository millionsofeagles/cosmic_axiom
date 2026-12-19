import axios from "axios";
import dotenv from "dotenv";
import express from "express";
import { authenticateRequest } from "../middleware/authenticateRequest.js";

dotenv.config();

const router = express.Router();
const FORGE_URL = process.env.FORGE_URL;

// GET /evidence/incident/:incidentId
router.get("/incident/:incidentId", authenticateRequest, async (req, res) => {
    try {
        const response = await axios.get(`${FORGE_URL}/evidence/incident/${req.params.incidentId}`, {
            headers: { Authorization: req.headers.authorization },
        });
        res.json(response.data);
    } catch (error) {
        console.error("Error fetching evidence:", error.response?.data || error.message);
        if (error.response) {
            res.status(error.response.status).json(error.response.data);
        } else {
            res.status(500).json({ error: "Failed to fetch evidence" });
        }
    }
});

// POST /evidence
router.post("/", authenticateRequest, async (req, res) => {
    try {
        const response = await axios.post(`${FORGE_URL}/evidence`, req.body, {
            headers: { Authorization: req.headers.authorization },
        });
        res.status(201).json(response.data);
    } catch (error) {
        console.error("Error creating evidence:", error.response?.data || error.message);
        if (error.response) {
            res.status(error.response.status).json(error.response.data);
        } else {
            res.status(500).json({ error: "Failed to create evidence" });
        }
    }
});

// PUT /evidence/:id
router.put("/:id", authenticateRequest, async (req, res) => {
    try {
        const response = await axios.put(`${FORGE_URL}/evidence/${req.params.id}`, req.body, {
            headers: { Authorization: req.headers.authorization },
        });
        res.json(response.data);
    } catch (error) {
        console.error("Error updating evidence:", error.response?.data || error.message);
        if (error.response) {
            res.status(error.response.status).json(error.response.data);
        } else {
            res.status(500).json({ error: "Failed to update evidence" });
        }
    }
});

// PATCH /evidence/:id/chain-of-custody
router.patch("/:id/chain-of-custody", authenticateRequest, async (req, res) => {
    try {
        const response = await axios.patch(`${FORGE_URL}/evidence/${req.params.id}/chain-of-custody`, req.body, {
            headers: { Authorization: req.headers.authorization },
        });
        res.json(response.data);
    } catch (error) {
        console.error("Error updating chain of custody:", error.response?.data || error.message);
        if (error.response) {
            res.status(error.response.status).json(error.response.data);
        } else {
            res.status(500).json({ error: "Failed to update chain of custody" });
        }
    }
});

// DELETE /evidence/:id
router.delete("/:id", authenticateRequest, async (req, res) => {
    try {
        const response = await axios.delete(`${FORGE_URL}/evidence/${req.params.id}`, {
            headers: { Authorization: req.headers.authorization },
        });
        res.json(response.data);
    } catch (error) {
        console.error("Error deleting evidence:", error.response?.data || error.message);
        if (error.response) {
            res.status(error.response.status).json(error.response.data);
        } else {
            res.status(500).json({ error: "Failed to delete evidence" });
        }
    }
});

export default router;
