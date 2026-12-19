import { PrismaClient } from "@prisma/client";
import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";

const prisma = new PrismaClient();
const router = Router();

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";
const JWT_EXPIRES_IN = "24h";

// Generate JWT token
const generateToken = (user) => {
    const jti = uuidv4();
    const payload = {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        customerId: user.customerId,
        type: user.role === "CUSTOMER" ? "portal" : "admin"
    };

    const token = jwt.sign(payload, JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN,
        jwtid: jti
    });

    return { token, jti };
};

// POST /portal/login - Customer user login
router.post("/login", async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required" });
    }

    try {
        // Find customer user
        const user = await prisma.user.findUnique({
            where: { 
                email,
                role: "CUSTOMER"
            }
        });

        if (!user || !user.isActive) {
            return res.status(401).json({ error: "Invalid credentials" });
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.passwordHash);
        if (!isValidPassword) {
            return res.status(401).json({ error: "Invalid credentials" });
        }

        // Generate token
        const { token, jti } = generateToken(user);

        // Store token in database
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24);

        await prisma.token.create({
            data: {
                jti,
                userId: user.id,
                expiresAt
            }
        });

        // Update last login
        await prisma.user.update({
            where: { id: user.id },
            data: { lastLogin: new Date() }
        });

        res.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                customerId: user.customerId
            }
        });
    } catch (err) {
        console.error("Portal login failed:", err);
        res.status(500).json({ error: "Login failed" });
    }
});

// POST /portal/logout - User logout
router.post("/logout", async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Missing authorization header" });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        
        // Revoke the token
        await prisma.token.update({
            where: { jti: decoded.jti },
            data: { revokedAt: new Date() }
        });

        res.json({ message: "Logged out successfully" });
    } catch (err) {
        console.error("Portal logout failed:", err);
        res.status(500).json({ error: "Logout failed" });
    }
});

// GET /portal/verify - Verify token using unified auth system
router.get("/verify", async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Missing authorization header" });
    }

    const token = authHeader.split(" ")[1];

    try {
        // Import the shared token verification
        const { verifyToken } = await import('../utils/tokenUtils.js');
        const result = await verifyToken(token);
        
        if (!result.valid) {
            return res.status(401).json({ error: "Invalid token" });
        }

        const decoded = result.payload;
        
        // Get user details
        const user = await prisma.user.findUnique({
            where: { id: decoded.sub },
            select: {
                id: true,
                username: true,
                name: true,
                role: true,
                customerId: true,
                isActive: true,
                lastLogin: true
            }
        });

        if (!user || !user.isActive || user.role !== "CUSTOMER") {
            return res.status(401).json({ error: "User account is disabled or invalid" });
        }

        res.json({
            id: user.id,
            username: user.username,
            name: user.name,
            role: user.role,
            customerId: user.customerId,
            lastLogin: user.lastLogin
        });
    } catch (err) {
        console.error("Portal token verification failed:", err);
        res.status(401).json({ error: "Invalid token" });
    }
});

// POST /portal/users - Create customer user (admin only)
router.post("/users", async (req, res) => {
    // TODO: Add admin authentication middleware
    const { email, name, password, customerId } = req.body;

    if (!email || !name || !password || !customerId) {
        return res.status(400).json({ error: "All fields are required" });
    }

    try {
        // Check if user already exists (by email or username)
        const existingUser = await prisma.user.findFirst({
            where: {
                OR: [
                    { email },
                    { username: email }
                ]
            }
        });

        if (existingUser) {
            return res.status(409).json({ error: "User already exists" });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Create customer user
        const user = await prisma.user.create({
            data: {
                email,
                name,
                passwordHash,
                customerId,
                role: "CUSTOMER"
            }
        });

        res.status(201).json({
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            customerId: user.customerId
        });
    } catch (err) {
        console.error("Failed to create customer user:", err);
        res.status(500).json({ error: "Failed to create user" });
    }
});

// PUT /portal/password - Change password
router.put("/password", async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Missing authorization header" });
    }

    const token = authHeader.split(" ")[1];
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: "Current and new passwords are required" });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        
        // Get user
        const user = await prisma.user.findUnique({
            where: { id: decoded.id }
        });

        if (!user || user.role !== "CUSTOMER") {
            return res.status(404).json({ error: "User not found" });
        }

        // Verify current password
        const isValidPassword = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!isValidPassword) {
            return res.status(401).json({ error: "Current password is incorrect" });
        }

        // Hash new password
        const newPasswordHash = await bcrypt.hash(newPassword, 10);

        // Update password
        await prisma.user.update({
            where: { id: user.id },
            data: { passwordHash: newPasswordHash }
        });

        res.json({ message: "Password changed successfully" });
    } catch (err) {
        console.error("Failed to change password:", err);
        res.status(500).json({ error: "Failed to change password" });
    }
});

// GET /portal/users - List customer users (admin only)
router.get("/users", async (req, res) => {
    // TODO: Add admin authentication middleware
    try {
        const users = await prisma.user.findMany({
            where: { role: "CUSTOMER" },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                customerId: true,
                isActive: true,
                createdAt: true,
                lastLogin: true
            },
            orderBy: { createdAt: "desc" }
        });

        res.json(users);
    } catch (err) {
        console.error("Failed to fetch customer users:", err);
        res.status(500).json({ error: "Failed to fetch users" });
    }
});

export default router;