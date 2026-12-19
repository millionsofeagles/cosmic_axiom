import { PrismaClient } from "@prisma/client";
import { Router } from "express";
import { authenticateRequest } from "../middleware/authenticateRequest.js";

const router = Router();
const prisma = new PrismaClient();

// GET /ioc/incident/:incidentId - Get all IOCs for an incident
router.get("/incident/:incidentId", authenticateRequest, async (req, res) => {
    const { incidentId } = req.params;

    try {
        const iocs = await prisma.incidentIOC.findMany({
            where: { incidentId },
            orderBy: { createdAt: "desc" },
        });

        res.json(iocs);
    } catch (err) {
        console.error(`Failed to get IOCs for incident ${incidentId}:`, err.message);
        res.status(500).json({ error: "Failed to fetch IOCs" });
    }
});

// POST /ioc - Create an IOC
router.post("/", authenticateRequest, async (req, res) => {
    const { incidentId, type, value, description, source, confidence, status, mitreTactic, mitreTechnique } = req.body;

    if (!incidentId || !type || !value) {
        return res.status(400).json({ error: "incidentId, type, and value are required" });
    }

    try {
        const ioc = await prisma.incidentIOC.create({
            data: {
                incidentId,
                type,
                value,
                description,
                source,
                confidence: confidence || "MEDIUM",
                status: status || "ACTIVE",
                mitreTactic,
                mitreTechnique,
            },
        });

        res.status(201).json(ioc);
    } catch (err) {
        console.error("Failed to create IOC:", err.message);
        res.status(500).json({ error: "Failed to create IOC" });
    }
});

// POST /ioc/bulk - Bulk create IOCs
router.post("/bulk", authenticateRequest, async (req, res) => {
    const { incidentId, iocs } = req.body;

    if (!incidentId || !iocs || !Array.isArray(iocs)) {
        return res.status(400).json({ error: "incidentId and iocs array are required" });
    }

    try {
        const data = iocs
            .filter(ioc => ioc.type && ioc.value)
            .map(ioc => ({
                incidentId,
                type: ioc.type,
                value: ioc.value,
                description: ioc.description || null,
                source: ioc.source || null,
                confidence: ioc.confidence || "MEDIUM",
                status: ioc.status || "ACTIVE",
                mitreTactic: ioc.mitreTactic || null,
                mitreTechnique: ioc.mitreTechnique || null,
            }));

        if (data.length === 0) {
            return res.status(400).json({ error: "No valid IOCs provided" });
        }

        const result = await prisma.incidentIOC.createMany({ data });

        res.status(201).json({
            message: `Successfully created ${result.count} IOCs`,
            count: result.count,
        });
    } catch (err) {
        console.error("Failed to bulk create IOCs:", err.message);
        res.status(500).json({ error: "Failed to bulk create IOCs" });
    }
});

// PUT /ioc/:id - Update an IOC
router.put("/:id", authenticateRequest, async (req, res) => {
    const { id } = req.params;
    const { type, value, description, source, confidence, status, mitreTactic, mitreTechnique } = req.body;

    try {
        const ioc = await prisma.incidentIOC.update({
            where: { id },
            data: {
                ...(type !== undefined && { type }),
                ...(value !== undefined && { value }),
                ...(description !== undefined && { description }),
                ...(source !== undefined && { source }),
                ...(confidence !== undefined && { confidence }),
                ...(status !== undefined && { status }),
                ...(mitreTactic !== undefined && { mitreTactic }),
                ...(mitreTechnique !== undefined && { mitreTechnique }),
            },
        });

        res.json(ioc);
    } catch (err) {
        console.error("Failed to update IOC:", err.message);
        res.status(500).json({ error: "Failed to update IOC" });
    }
});

// DELETE /ioc/:id - Delete an IOC
router.delete("/:id", authenticateRequest, async (req, res) => {
    const { id } = req.params;

    try {
        await prisma.incidentIOC.delete({ where: { id } });
        res.json({ message: "IOC deleted successfully" });
    } catch (err) {
        console.error("Failed to delete IOC:", err.message);
        res.status(500).json({ error: "Failed to delete IOC" });
    }
});

export default router;
