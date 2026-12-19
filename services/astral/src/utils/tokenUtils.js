import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid'; // Add at the top if not already imported
dotenv.config();


const prisma = new PrismaClient();
const TOKEN_EXPIRY = process.env.TOKEN_EXPIRY

const privateKey = fs.readFileSync("src/keys/"+process.env.JWT_PRIVATE_KEY, 'utf8');
const publicKey = fs.readFileSync("src/keys/"+process.env.JWT_PUBLIC_KEY, 'utf8');

export function generateToken(user) {
    const payload = {
        sub: user.id,
        username: user.username,
        role: user.role,
        jti: uuidv4(),
    };
    
    // Add customerId for customer users
    if (user.customerId) {
        payload.customerId = user.customerId;
    }
    
    return jwt.sign(
        payload,
        privateKey,
        {   algorithm: 'RS256',
            expiresIn: TOKEN_EXPIRY }
    );
}

export async function verifyToken(token) {
    try {
        const decoded = jwt.verify(token, publicKey, { algorithms: ['RS256'] });
        const jti = decoded.jti;
        // If a token with this jti exists, it's revoked
        const revokedToken = await prisma.token.findUnique({ where: { jti } });
        if (revokedToken) return null;
        return { valid:true, payload: decoded}
    } catch (err) {
        // Don't leak token or sensitive details
        console.error('Token verification failed:', err.message);
        return { valid:true, reason: 'Token verification failed: ' + err.message}
    }
}

export function decodeToken(token) {
    return jwt.decode(token); // does not verify signature!
}
