import { PrismaClient } from "@prisma/client";
import { Router } from "express";
import { authenticateRequest } from "../middleware/authenticateRequest.js";

const router = Router();
const prisma = new PrismaClient();

// GET /evidence/incident/:incidentId - Get all evidence for an incident
router.get("/incident/:incidentId", authenticateRequest, async (req, res) => {
    const { incidentId } = req.params;

    try {
        const evidence = await prisma.evidence.findMany({
            where: { incidentId },
            orderBy: { createdAt: "desc" },
        });

        res.json(evidence);
    } catch (err) {
        console.error(`Failed to get evidence for incident ${incidentId}:`, err.message);
        res.status(500).json({ error: "Failed to fetch evidence" });
    }
});

// POST /evidence - Create an evidence record
router.post("/", authenticateRequest, async (req, res) => {
    const {
        incidentId, type, name, description, collectedAt, collectedBy,
        storageLocation, hash, chainOfCustody, notes,
    } = req.body;

    if (!incidentId || !type || !name) {
        return res.status(400).json({ error: "incidentId, type, and name are required" });
    }

    try {
        const evidence = await prisma.evidence.create({
            data: {
                incidentId,
                type,
                name,
                description,
                collectedAt: collectedAt ? new Date(collectedAt) : null,
                collectedBy,
                storageLocation,
                hash,
                chainOfCustody: chainOfCustody || [],
                notes,
            },
        });

        res.status(201).json(evidence);
    } catch (err) {
        console.error("Failed to create evidence:", err.message);
        res.status(500).json({ error: "Failed to create evidence" });
    }
});

// PUT /evidence/:id - Update an evidence record
router.put("/:id", authenticateRequest, async (req, res) => {
    const { id } = req.params;
    const {
        type, name, description, collectedAt, collectedBy,
        storageLocation, hash, chainOfCustody, notes,
    } = req.body;

    try {
        const evidence = await prisma.evidence.update({
            where: { id },
            data: {
                ...(type !== undefined && { type }),
                ...(name !== undefined && { name }),
                ...(description !== undefined && { description }),
                ...(collectedAt !== undefined && { collectedAt: collectedAt ? new Date(collectedAt) : null }),
                ...(collectedBy !== undefined && { collectedBy }),
                ...(storageLocation !== undefined && { storageLocation }),
                ...(hash !== undefined && { hash }),
                ...(chainOfCustody !== undefined && { chainOfCustody }),
                ...(notes !== undefined && { notes }),
            },
        });

        res.json(evidence);
    } catch (err) {
        console.error("Failed to update evidence:", err.message);
        res.status(500).json({ error: "Failed to update evidence" });
    }
});

// PATCH /evidence/:id/chain-of-custody - Append to chain of custody
router.patch("/:id/chain-of-custody", authenticateRequest, async (req, res) => {
    const { id } = req.params;
    const { entry } = req.body;

    if (!entry) {
        return res.status(400).json({ error: "entry is required" });
    }

    try {
        const existing = await prisma.evidence.findUnique({ where: { id } });
        if (!existing) {
            return res.status(404).json({ error: "Evidence not found" });
        }

        const chain = Array.isArray(existing.chainOfCustody) ? existing.chainOfCustody : [];
        chain.push({
            ...entry,
            timestamp: entry.timestamp || new Date().toISOString(),
        });

        const evidence = await prisma.evidence.update({
            where: { id },
            data: { chainOfCustody: chain },
        });

        res.json(evidence);
    } catch (err) {
        console.error("Failed to update chain of custody:", err.message);
        res.status(500).json({ error: "Failed to update chain of custody" });
    }
});

// DELETE /evidence/:id - Delete an evidence record
router.delete("/:id", authenticateRequest, async (req, res) => {
    const { id } = req.params;

    try {
        await prisma.evidence.delete({ where: { id } });
        res.json({ message: "Evidence deleted successfully" });
    } catch (err) {
        console.error("Failed to delete evidence:", err.message);
        res.status(500).json({ error: "Failed to delete evidence" });
    }
});

export default router;
