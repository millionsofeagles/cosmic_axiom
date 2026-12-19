import { PrismaClient } from "@prisma/client";
import { Router } from "express";
import { authenticateRequest } from "../middleware/authenticateRequest.js";

const router = Router();
const prisma = new PrismaClient();

// GET /timeline/incident/:incidentId - Get all timeline events for an incident
router.get("/incident/:incidentId", authenticateRequest, async (req, res) => {
    const { incidentId } = req.params;

    try {
        const events = await prisma.timelineEvent.findMany({
            where: { incidentId },
            orderBy: { occurredAt: "asc" },
        });

        res.json(events);
    } catch (err) {
        console.error(`Failed to get timeline events for incident ${incidentId}:`, err.message);
        res.status(500).json({ error: "Failed to fetch timeline events" });
    }
});

// POST /timeline - Create a timeline event
router.post("/", authenticateRequest, async (req, res) => {
    const { incidentId, occurredAt, eventType, title, description, source, artifacts } = req.body;

    if (!incidentId || !occurredAt || !title) {
        return res.status(400).json({ error: "incidentId, occurredAt, and title are required" });
    }

    try {
        const event = await prisma.timelineEvent.create({
            data: {
                incidentId,
                occurredAt: new Date(occurredAt),
                eventType: eventType || "OTHER",
                title,
                description,
                source,
                artifacts: artifacts || [],
            },
        });

        res.status(201).json(event);
    } catch (err) {
        console.error("Failed to create timeline event:", err.message);
        res.status(500).json({ error: "Failed to create timeline event" });
    }
});

// PUT /timeline/:id - Update a timeline event
router.put("/:id", authenticateRequest, async (req, res) => {
    const { id } = req.params;
    const { occurredAt, eventType, title, description, source, artifacts } = req.body;

    try {
        const event = await prisma.timelineEvent.update({
            where: { id },
            data: {
                ...(occurredAt !== undefined && { occurredAt: new Date(occurredAt) }),
                ...(eventType !== undefined && { eventType }),
                ...(title !== undefined && { title }),
                ...(description !== undefined && { description }),
                ...(source !== undefined && { source }),
                ...(artifacts !== undefined && { artifacts }),
            },
        });

        res.json(event);
    } catch (err) {
        console.error("Failed to update timeline event:", err.message);
        res.status(500).json({ error: "Failed to update timeline event" });
    }
});

// DELETE /timeline/:id - Delete a timeline event
router.delete("/:id", authenticateRequest, async (req, res) => {
    const { id } = req.params;

    try {
        await prisma.timelineEvent.delete({ where: { id } });
        res.json({ message: "Timeline event deleted successfully" });
    } catch (err) {
        console.error("Failed to delete timeline event:", err.message);
        res.status(500).json({ error: "Failed to delete timeline event" });
    }
});

export default router;
