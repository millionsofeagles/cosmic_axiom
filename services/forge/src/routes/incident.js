import { PrismaClient } from "@prisma/client";
import { Router } from "express";
import { authenticateRequest } from "../middleware/authenticateRequest.js";

const router = Router();
const prisma = new PrismaClient();

// GET /incident/:engagementId - Get incident for an engagement
router.get("/:engagementId", authenticateRequest, async (req, res) => {
    const { engagementId } = req.params;

    try {
        const incident = await prisma.incident.findUnique({
            where: { engagementId },
            include: {
                timelineEvents: { orderBy: { occurredAt: "asc" } },
                indicators: { orderBy: { createdAt: "desc" } },
                affectedSystems: { orderBy: { createdAt: "desc" } },
                responseActions: { orderBy: [{ priority: "asc" }, { createdAt: "desc" }] },
                evidence: { orderBy: { createdAt: "desc" } },
            },
        });

        if (!incident) {
            return res.status(404).json({ error: "Incident not found for this engagement" });
        }

        res.json(incident);
    } catch (err) {
        console.error(`Failed to get incident for engagement ${engagementId}:`, err.message);
        res.status(500).json({ error: "Failed to fetch incident" });
    }
});

// POST /incident - Create an incident for an engagement
router.post("/", authenticateRequest, async (req, res) => {
    const {
        engagementId, classification, severity, phase, activePhases,
        detectedAt, detectionMethod, reportedBy, initialVector, threatActor,
        affectedBusinessUnits, dataTypesAtRisk, estimatedRecords,
        regulatoryNotification, notificationDeadline,
    } = req.body;

    if (!engagementId) {
        return res.status(400).json({ error: "engagementId is required" });
    }

    try {
        const incident = await prisma.incident.create({
            data: {
                engagementId,
                classification: classification || "OTHER",
                severity: severity || "P3",
                phase: phase || "DETECTION",
                activePhases: activePhases || ["DETECTION", "TRIAGE", "CONTAINMENT", "ERADICATION", "RECOVERY", "POST_INCIDENT", "CLOSED"],
                detectedAt: detectedAt ? new Date(detectedAt) : null,
                detectionMethod,
                reportedBy,
                initialVector,
                threatActor,
                affectedBusinessUnits: affectedBusinessUnits || [],
                dataTypesAtRisk: dataTypesAtRisk || [],
                estimatedRecords: estimatedRecords || null,
                regulatoryNotification: regulatoryNotification || null,
                notificationDeadline: notificationDeadline ? new Date(notificationDeadline) : null,
            },
        });

        res.status(201).json(incident);
    } catch (err) {
        console.error("Failed to create incident:", err.message);
        res.status(500).json({ error: "Failed to create incident" });
    }
});

// PUT /incident/:engagementId - Update an incident
router.put("/:engagementId", authenticateRequest, async (req, res) => {
    const { engagementId } = req.params;
    const {
        classification, severity, phase, activePhases,
        detectedAt, detectionMethod, reportedBy, initialVector, threatActor,
        affectedBusinessUnits, dataTypesAtRisk, estimatedRecords,
        regulatoryNotification, notificationDeadline,
        containedAt, eradicatedAt, recoveredAt, closedAt,
    } = req.body;

    try {
        const incident = await prisma.incident.update({
            where: { engagementId },
            data: {
                ...(classification !== undefined && { classification }),
                ...(severity !== undefined && { severity }),
                ...(phase !== undefined && { phase }),
                ...(activePhases !== undefined && { activePhases }),
                ...(detectedAt !== undefined && { detectedAt: detectedAt ? new Date(detectedAt) : null }),
                ...(detectionMethod !== undefined && { detectionMethod }),
                ...(reportedBy !== undefined && { reportedBy }),
                ...(initialVector !== undefined && { initialVector }),
                ...(threatActor !== undefined && { threatActor }),
                ...(affectedBusinessUnits !== undefined && { affectedBusinessUnits }),
                ...(dataTypesAtRisk !== undefined && { dataTypesAtRisk }),
                ...(estimatedRecords !== undefined && { estimatedRecords }),
                ...(regulatoryNotification !== undefined && { regulatoryNotification }),
                ...(notificationDeadline !== undefined && { notificationDeadline: notificationDeadline ? new Date(notificationDeadline) : null }),
                ...(containedAt !== undefined && { containedAt: containedAt ? new Date(containedAt) : null }),
                ...(eradicatedAt !== undefined && { eradicatedAt: eradicatedAt ? new Date(eradicatedAt) : null }),
                ...(recoveredAt !== undefined && { recoveredAt: recoveredAt ? new Date(recoveredAt) : null }),
                ...(closedAt !== undefined && { closedAt: closedAt ? new Date(closedAt) : null }),
            },
        });

        res.json(incident);
    } catch (err) {
        console.error("Failed to update incident:", err.message);
        res.status(500).json({ error: "Failed to update incident" });
    }
});

// PATCH /incident/:engagementId/phase - Transition incident phase
router.patch("/:engagementId/phase", authenticateRequest, async (req, res) => {
    const { engagementId } = req.params;
    const { phase } = req.body;

    if (!phase) {
        return res.status(400).json({ error: "phase is required" });
    }

    try {
        const now = new Date();
        const timestampMap = {
            CONTAINMENT: { containedAt: now },
            ERADICATION: { eradicatedAt: now },
            RECOVERY: { recoveredAt: now },
            CLOSED: { closedAt: now },
        };

        const incident = await prisma.incident.update({
            where: { engagementId },
            data: {
                phase,
                ...(timestampMap[phase] || {}),
            },
        });

        res.json(incident);
    } catch (err) {
        console.error("Failed to update incident phase:", err.message);
        res.status(500).json({ error: "Failed to update incident phase" });
    }
});

// DELETE /incident/:engagementId - Delete an incident
router.delete("/:engagementId", authenticateRequest, async (req, res) => {
    const { engagementId } = req.params;

    try {
        await prisma.incident.delete({
            where: { engagementId },
        });

        res.json({ message: "Incident deleted successfully" });
    } catch (err) {
        console.error("Failed to delete incident:", err.message);
        res.status(500).json({ error: "Failed to delete incident" });
    }
});

export default router;
