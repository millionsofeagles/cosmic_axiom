import { PrismaClient } from "@prisma/client";
import { Router } from "express";
import { authenticateRequest } from "../middleware/authenticateRequest.js";

const prisma = new PrismaClient();
const router = Router();

// The settings the platform knows, with defaults and validation. Unknown
// keys 404 rather than becoming a dumping ground.
const SETTINGS = {
    qaThreshold: {
        fallback: 80,
        validate: (v) => Number.isFinite(Number(v)) && Number(v) >= 1 && Number(v) <= 100,
        normalise: (v) => Math.round(Number(v)),
    },
};

// GET /settings/:key - current value, or the default when never set
router.get("/:key", authenticateRequest, async (req, res) => {
    const spec = SETTINGS[req.params.key];
    if (!spec) return res.status(404).json({ error: "Unknown setting" });
    try {
        const row = await prisma.setting.findUnique({ where: { key: req.params.key } });
        res.json({ key: req.params.key, value: row ? row.value : spec.fallback, isDefault: !row });
    } catch (err) {
        console.error("Failed to read setting:", err);
        res.status(500).json({ error: "Failed to read setting" });
    }
});

// PUT /settings/:key - admin only
router.put("/:key", authenticateRequest, async (req, res) => {
    const role = req.user?.payload?.role ?? req.user?.role;
    if (role !== "ADMIN") return res.status(403).json({ error: "Only administrators can change settings" });

    const spec = SETTINGS[req.params.key];
    if (!spec) return res.status(404).json({ error: "Unknown setting" });
    const { value } = req.body ?? {};
    if (!spec.validate(value)) return res.status(400).json({ error: "Invalid value for this setting" });

    const normalised = spec.normalise(value);
    try {
        const saved = await prisma.setting.upsert({
            where: { key: req.params.key },
            create: { key: req.params.key, value: normalised },
            update: { value: normalised },
        });
        res.json({ key: saved.key, value: saved.value, isDefault: false });
    } catch (err) {
        console.error("Failed to save setting:", err);
        res.status(500).json({ error: "Failed to save setting" });
    }
});

export default router;
