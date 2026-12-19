import axios from "axios";
import dotenv from "dotenv";
import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

dotenv.config();

const router = express.Router();
const ASTRAL_URL = process.env.ASTRAL_URL;
const FORGE_URL = process.env.FORGE_URL;
const SINGULARITY_URL = process.env.SINGULARITY_URL;
const HORIZON_URL = process.env.HORIZON_URL;

// Customer portal authentication middleware
const authenticatePortalUser = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Missing or invalid authorization header" });
    }

    const token = authHeader.split(" ")[1];
    
    try {
        // Verify portal token with Astral
        const response = await axios.get(`${ASTRAL_URL}/portal/verify`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        
        req.portalUser = response.data;
        next();
    } catch (err) {
        console.error("Portal authentication failed:", err.message);
        return res.status(401).json({ error: "Invalid or expired token" });
    }
};

// POST /portal/login - Customer portal login
router.post("/login", async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required" });
    }

    try {
        // Authenticate with Astral portal service
        const response = await axios.post(`${ASTRAL_URL}/portal/login`, {
            email,
            password
        });

        res.json(response.data);
    } catch (err) {
        console.error("Portal login failed:", err.message);
        if (err.response && err.response.status === 401) {
            res.status(401).json({ error: "Invalid credentials" });
        } else {
            res.status(500).json({ error: "Login failed" });
        }
    }
});

// POST /portal/logout - Customer portal logout
router.post("/logout", authenticatePortalUser, async (req, res) => {
    try {
        await axios.post(`${ASTRAL_URL}/portal/logout`, {}, {
            headers: { Authorization: req.headers.authorization }
        });
        
        res.json({ message: "Logged out successfully" });
    } catch (err) {
        console.error("Portal logout failed:", err.message);
        res.status(500).json({ error: "Logout failed" });
    }
});

// GET /portal/engagements - Get customer's engagements
router.get("/engagements", authenticatePortalUser, async (req, res) => {
    try {
        console.log(`Portal user ${req.portalUser.customerId} requesting engagements`);
        
        // Get all engagements for this customer
        const engagementsRes = await axios.get(`${FORGE_URL}/engagement`, {
            headers: { Authorization: req.headers.authorization }
        });
        
        console.log(`Found ${engagementsRes.data.length} total engagements`);
        
        // Filter to only this customer's engagements
        const customerEngagements = engagementsRes.data.filter(
            eng => eng.customerId === req.portalUser.customerId
        );
        
        console.log(`Filtered to ${customerEngagements.length} engagements for customer ${req.portalUser.customerId}`);

        // Enrich with reports and RoEs
        const enrichedEngagements = await Promise.all(
            customerEngagements.map(async (engagement) => {
                console.log(`Fetching documents for engagement ${engagement.id} (${engagement.name})`);
                
                // Get reports for this engagement
                const reportsRes = await axios.get(
                    `${SINGULARITY_URL}/reports?engagementId=${engagement.id}`,
                    { headers: { Authorization: req.headers.authorization } }
                );
                
                console.log(`Found ${reportsRes.data.length} reports for engagement ${engagement.id}`);
                
                // Get RoEs for this engagement
                const roesRes = await axios.get(
                    `${SINGULARITY_URL}/roe?engagementId=${engagement.id}`,
                    { headers: { Authorization: req.headers.authorization } }
                );
                
                console.log(`Found ${roesRes.data.length} RoEs for engagement ${engagement.id}`);

                return {
                    ...engagement,
                    reports: reportsRes.data.map(r => ({
                        id: r.id,
                        title: r.title,
                        status: r.status,
                        createdAt: r.createdAt
                    })),
                    roes: roesRes.data.map(r => ({
                        id: r.id,
                        title: r.title,
                        status: r.status,
                        version: r.version,
                        createdAt: r.createdAt,
                        approvedAt: r.approvedAt
                    }))
                };
            })
        );

        res.json(enrichedEngagements);
    } catch (err) {
        console.error("Failed to fetch customer engagements:", err.message);
        res.status(500).json({ error: "Failed to fetch engagements" });
    }
});

// GET /portal/engagements/:id - Get specific engagement details
router.get("/engagements/:id", authenticatePortalUser, async (req, res) => {
    try {
        // Get engagement details
        const engagementRes = await axios.get(
            `${FORGE_URL}/engagement/${req.params.id}`,
            { headers: { Authorization: req.headers.authorization } }
        );
        
        const engagement = engagementRes.data;
        
        // Verify this engagement belongs to the customer
        if (engagement.customerId !== req.portalUser.customerId) {
            return res.status(403).json({ error: "Access denied" });
        }

        // Get associated data
        const [reportsRes, roesRes, scopesRes] = await Promise.all([
            axios.get(`${SINGULARITY_URL}/reports?engagementId=${req.params.id}`, {
                headers: { Authorization: req.headers.authorization }
            }),
            axios.get(`${SINGULARITY_URL}/roe?engagementId=${req.params.id}`, {
                headers: { Authorization: req.headers.authorization }
            }),
            axios.get(`${FORGE_URL}/scope/engagement/${req.params.id}`, {
                headers: { Authorization: req.headers.authorization }
            }).catch(() => ({ data: [] }))
        ]);

        res.json({
            ...engagement,
            reports: reportsRes.data,
            roes: roesRes.data,
            scopes: scopesRes.data
        });
    } catch (err) {
        console.error("Failed to fetch engagement details:", err.message);
        res.status(500).json({ error: "Failed to fetch engagement details" });
    }
});

// GET /portal/documents/:type/:id - Download documents (reports/RoEs)
router.get("/documents/:type/:id", authenticatePortalUser, async (req, res) => {
    const { type, id } = req.params;
    
    if (!['report', 'roe'].includes(type)) {
        return res.status(400).json({ error: "Invalid document type" });
    }

    try {
        console.log(`Portal document request: ${type}/${id} for user ${req.portalUser.customerId}`);
        
        // First verify the document belongs to this customer
        let documentRes;
        if (type === 'report') {
            console.log(`Fetching report from: ${SINGULARITY_URL}/reports/${id}`);
            documentRes = await axios.get(`${SINGULARITY_URL}/reports/${id}`, {
                headers: { Authorization: req.headers.authorization }
            });
        } else {
            console.log(`Fetching RoE from: ${SINGULARITY_URL}/roe/${id}`);
            documentRes = await axios.get(`${SINGULARITY_URL}/roe/${id}`, {
                headers: { Authorization: req.headers.authorization }
            });
        }
        
        console.log(`Document found:`, documentRes.data);

        // Get the engagement to verify ownership
        const engagementRes = await axios.get(
            `${FORGE_URL}/engagement/${documentRes.data.engagementId}`,
            { headers: { Authorization: req.headers.authorization } }
        );
        
        if (engagementRes.data.customerId !== req.portalUser.customerId) {
            return res.status(403).json({ error: "Access denied" });
        }

        // Generate PDF
        const pdfRes = await axios.get(
            `${HORIZON_URL}/${type}/${id}/pdf`,
            { 
                headers: { Authorization: req.headers.authorization },
                responseType: 'arraybuffer'
            }
        );

        // Check if this is for inline viewing (document viewer) or download
        const isInline = req.query.inline === 'true';
        
        res.set({
            'Content-Type': 'application/pdf',
            'Content-Disposition': isInline 
                ? `inline; filename="${type}-${id}.pdf"`
                : `attachment; filename="${type}-${id}.pdf"`,
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0'
        });
        
        // Add CORS headers for iframe viewing
        if (isInline) {
            res.set({
                'X-Frame-Options': 'SAMEORIGIN',
                'Content-Security-Policy': 'frame-ancestors \'self\''
            });
        }
        
        res.send(Buffer.from(pdfRes.data));
    } catch (err) {
        console.error("Failed to download document:", err.message);
        res.status(500).json({ error: "Failed to download document" });
    }
});

// GET /portal/profile - Get customer profile
router.get("/profile", authenticatePortalUser, async (req, res) => {
    try {
        // Get customer details
        const customerRes = await axios.get(
            `${FORGE_URL}/customer/${req.portalUser.customerId}`,
            { headers: { Authorization: req.headers.authorization } }
        );

        res.json({
            email: req.portalUser.email,
            customer: customerRes.data,
            lastLogin: req.portalUser.lastLogin
        });
    } catch (err) {
        console.error("Failed to fetch profile:", err.message);
        res.status(500).json({ error: "Failed to fetch profile" });
    }
});

// PUT /portal/profile/password - Change password
router.put("/profile/password", authenticatePortalUser, async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: "Current and new passwords are required" });
    }

    try {
        const response = await axios.put(`${ASTRAL_URL}/portal/password`, {
            currentPassword,
            newPassword
        }, {
            headers: { Authorization: req.headers.authorization }
        });

        res.json(response.data);
    } catch (err) {
        console.error("Failed to change password:", err.message);
        if (err.response && err.response.status === 401) {
            res.status(401).json({ error: "Current password is incorrect" });
        } else {
            res.status(500).json({ error: "Failed to change password" });
        }
    }
});

export default router;