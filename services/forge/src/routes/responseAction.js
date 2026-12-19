import { PrismaClient } from "@prisma/client";
import { Router } from "express";
import { authenticateRequest } from "../middleware/authenticateRequest.js";

const router = Router();
const prisma = new PrismaClient();

// GET /response-action/incident/:incidentId - Get all response actions for an incident
router.get("/incident/:incidentId", authenticateRequest, async (req, res) => {
    const { incidentId } = req.params;

    try {
        const actions = await prisma.responseAction.findMany({
            where: { incidentId },
            orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
        });

        res.json(actions);
    } catch (err) {
        console.error(`Failed to get response actions for incident ${incidentId}:`, err.message);
        res.status(500).json({ error: "Failed to fetch response actions" });
    }
});

// POST /response-action - Create a response action
router.post("/", authenticateRequest, async (req, res) => {
    const {
        incidentId, actionType, title, description, target,
        assignedTo, status, priority, notes,
    } = req.body;

    if (!incidentId || !actionType || !title) {
        return res.status(400).json({ error: "incidentId, actionType, and title are required" });
    }

    try {
        const action = await prisma.responseAction.create({
            data: {
                incidentId,
                actionType,
                title,
                description,
                target,
                assignedTo,
                status: status || "PLANNED",
                priority: priority || "MEDIUM",
                notes,
            },
        });

        res.status(201).json(action);
    } catch (err) {
        console.error("Failed to create response action:", err.message);
        res.status(500).json({ error: "Failed to create response action" });
    }
});

// PUT /response-action/:id - Update a response action
router.put("/:id", authenticateRequest, async (req, res) => {
    const { id } = req.params;
    const {
        actionType, title, description, target,
        assignedTo, status, priority, completedAt, verifiedAt, notes,
    } = req.body;

    try {
        const action = await prisma.responseAction.update({
            where: { id },
            data: {
                ...(actionType !== undefined && { actionType }),
                ...(title !== undefined && { title }),
                ...(description !== undefined && { description }),
                ...(target !== undefined && { target }),
                ...(assignedTo !== undefined && { assignedTo }),
                ...(status !== undefined && { status }),
                ...(priority !== undefined && { priority }),
                ...(completedAt !== undefined && { completedAt: completedAt ? new Date(completedAt) : null }),
                ...(verifiedAt !== undefined && { verifiedAt: verifiedAt ? new Date(verifiedAt) : null }),
                ...(notes !== undefined && { notes }),
            },
        });

        res.json(action);
    } catch (err) {
        console.error("Failed to update response action:", err.message);
        res.status(500).json({ error: "Failed to update response action" });
    }
});

// PATCH /response-action/:id/status - Quick status update
router.patch("/:id/status", authenticateRequest, async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
        return res.status(400).json({ error: "status is required" });
    }

    try {
        const now = new Date();
        const action = await prisma.responseAction.update({
            where: { id },
            data: {
                status,
                ...(status === "COMPLETED" && { completedAt: now }),
                ...(status === "VERIFIED" && { verifiedAt: now }),
            },
        });

        res.json(action);
    } catch (err) {
        console.error("Failed to update response action status:", err.message);
        res.status(500).json({ error: "Failed to update response action status" });
    }
});

// DELETE /response-action/:id - Delete a response action
router.delete("/:id", authenticateRequest, async (req, res) => {
    const { id } = req.params;

    try {
        await prisma.responseAction.delete({ where: { id } });
        res.json({ message: "Response action deleted successfully" });
    } catch (err) {
        console.error("Failed to delete response action:", err.message);
        res.status(500).json({ error: "Failed to delete response action" });
    }
});

export default router;
