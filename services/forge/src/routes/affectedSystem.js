import { PrismaClient } from "@prisma/client";
import { Router } from "express";
import { authenticateRequest } from "../middleware/authenticateRequest.js";

const router = Router();
const prisma = new PrismaClient();

// GET /affected-system/incident/:incidentId - Get all affected systems for an incident
router.get("/incident/:incidentId", authenticateRequest, async (req, res) => {
    const { incidentId } = req.params;

    try {
        const systems = await prisma.iRAffectedSystem.findMany({
            where: { incidentId },
            orderBy: { createdAt: "desc" },
        });

        res.json(systems);
    } catch (err) {
        console.error(`Failed to get affected systems for incident ${incidentId}:`, err.message);
        res.status(500).json({ error: "Failed to fetch affected systems" });
    }
});

// POST /affected-system - Create an affected system
router.post("/", authenticateRequest, async (req, res) => {
    const {
        incidentId, identifier, systemType, impactType,
        containmentStatus, recoveryStatus, evidenceCollected, forensicImage, notes,
    } = req.body;

    if (!incidentId || !identifier) {
        return res.status(400).json({ error: "incidentId and identifier are required" });
    }

    try {
        const system = await prisma.iRAffectedSystem.create({
            data: {
                incidentId,
                identifier,
                systemType: systemType || null,
                impactType: impactType || "UNKNOWN",
                containmentStatus: containmentStatus || "NOT_CONTAINED",
                recoveryStatus: recoveryStatus || "NOT_STARTED",
                evidenceCollected: evidenceCollected || false,
                forensicImage: forensicImage || false,
                notes,
            },
        });

        res.status(201).json(system);
    } catch (err) {
        console.error("Failed to create affected system:", err.message);
        res.status(500).json({ error: "Failed to create affected system" });
    }
});

// PUT /affected-system/:id - Update an affected system
router.put("/:id", authenticateRequest, async (req, res) => {
    const { id } = req.params;
    const {
        identifier, systemType, impactType,
        containmentStatus, recoveryStatus, evidenceCollected, forensicImage, notes,
    } = req.body;

    try {
        const system = await prisma.iRAffectedSystem.update({
            where: { id },
            data: {
                ...(identifier !== undefined && { identifier }),
                ...(systemType !== undefined && { systemType }),
                ...(impactType !== undefined && { impactType }),
                ...(containmentStatus !== undefined && { containmentStatus }),
                ...(recoveryStatus !== undefined && { recoveryStatus }),
                ...(evidenceCollected !== undefined && { evidenceCollected }),
                ...(forensicImage !== undefined && { forensicImage }),
                ...(notes !== undefined && { notes }),
            },
        });

        res.json(system);
    } catch (err) {
        console.error("Failed to update affected system:", err.message);
        res.status(500).json({ error: "Failed to update affected system" });
    }
});

// DELETE /affected-system/:id - Delete an affected system
router.delete("/:id", authenticateRequest, async (req, res) => {
    const { id } = req.params;

    try {
        await prisma.iRAffectedSystem.delete({ where: { id } });
        res.json({ message: "Affected system deleted successfully" });
    } catch (err) {
        console.error("Failed to delete affected system:", err.message);
        res.status(500).json({ error: "Failed to delete affected system" });
    }
});

export default router;
