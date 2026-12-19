import { generatePdf, generateBriefingPdf, generateRoePdf } from "../services/generateReport.js";
import fs from "fs";
import path from "path";
import axios from "axios";

export const generatePdfReport = async (req, res) => {
    const { report, engagement, existingFilename } = req.body;

    if (!report || !engagement) {
        return res.status(400).json({ error: "Missing report, engagement, or sections data" });
    }

    try {
        // Step 1: Generate the PDF using provided data
        const filePath = await generatePdf({ report, engagement, existingFilename });

        // Step 2: Return the path to the generated file
        res.status(200).json({ url: `/generated/${filePath}` });
    } catch (err) {
        console.error("Failed to generate PDF:", err.message);
        res.status(500).json({ error: "PDF generation failed" });
    }
};

export const generateBriefingReport = async (req, res) => {
    const { report, engagement, existingFilename } = req.body;

    if (!report || !engagement) {
        return res.status(400).json({ error: "Missing report or engagement data" });
    }

    try {
        // Generate the briefing PDF using provided data
        const filePath = await generateBriefingPdf({ report, engagement, existingFilename });

        // Return the path to the generated file
        res.status(200).json({ url: `/generated/${filePath}` });
    } catch (err) {
        console.error("Failed to generate briefing PDF:", err.message);
        res.status(500).json({ error: "Briefing PDF generation failed" });
    }
};

export const generateRoeReport = async (req, res) => {
    const { roe, engagement, existingFilename } = req.body;

    if (!roe || !engagement) {
        return res.status(400).json({ error: "Missing roe or engagement data" });
    }

    try {
        // Generate the RoE PDF using provided data
        const filePath = await generateRoePdf({ roe, engagement, existingFilename });

        // Return the path to the generated file
        res.status(200).json({ url: `/generated/${filePath}`, filename: filePath });
    } catch (err) {
        console.error("Failed to generate RoE PDF:", err.message);
        res.status(500).json({ error: "RoE PDF generation failed" });
    }
};

export const deleteFile = async (req, res) => {
    const { filename } = req.params;
    
    if (!filename || !filename.endsWith('.pdf')) {
        return res.status(400).json({ error: "Invalid filename" });
    }
    
    try {
        const outputDir = path.resolve("generated");
        const filepath = path.join(outputDir, filename);
        
        // Check if file exists and delete it
        if (fs.existsSync(filepath)) {
            fs.unlinkSync(filepath);
            res.json({ message: "File deleted successfully" });
        } else {
            res.status(404).json({ error: "File not found" });
        }
    } catch (err) {
        console.error("Failed to delete file:", err.message);
        res.status(500).json({ error: "File deletion failed" });
    }
};

// New functions for serving PDFs by ID
export const servePdfReportById = async (req, res) => {
    const { id } = req.params;
    
    if (!id) {
        return res.status(400).json({ error: "Missing report ID" });
    }

    try {
        const SINGULARITY_URL = process.env.SINGULARITY_URL;
        const FORGE_URL = process.env.FORGE_URL;
        
        // Fetch report data
        const reportRes = await axios.get(`${SINGULARITY_URL}/reports/${id}`, {
            headers: { Authorization: req.headers.authorization }
        });
        
        // Fetch engagement data
        const engagementRes = await axios.get(`${FORGE_URL}/engagement/${reportRes.data.engagementId}`, {
            headers: { Authorization: req.headers.authorization }
        });
        
        // Generate PDF and serve it directly
        const filePath = await generatePdf({
            report: reportRes.data,
            engagement: engagementRes.data
        });
        
        const outputDir = path.resolve("generated");
        const fullPath = path.join(outputDir, filePath);
        
        // Send the PDF file
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'inline; filename="report.pdf"');
        
        const fileStream = fs.createReadStream(fullPath);
        fileStream.pipe(res);
        
        // Clean up file after sending
        fileStream.on('end', () => {
            setTimeout(() => {
                if (fs.existsSync(fullPath)) {
                    fs.unlinkSync(fullPath);
                }
            }, 1000);
        });
        
    } catch (err) {
        console.error("Failed to serve PDF report:", err.message);
        res.status(500).json({ error: "Failed to generate PDF report" });
    }
};

export const servePdfRoeById = async (req, res) => {
    const { id } = req.params;
    
    if (!id) {
        return res.status(400).json({ error: "Missing RoE ID" });
    }

    try {
        const SINGULARITY_URL = process.env.SINGULARITY_URL;
        const FORGE_URL = process.env.FORGE_URL;
        
        // Fetch RoE data
        const roeRes = await axios.get(`${SINGULARITY_URL}/roe/${id}`, {
            headers: { Authorization: req.headers.authorization }
        });
        
        // Fetch engagement data
        const engagementRes = await axios.get(`${FORGE_URL}/engagement/${roeRes.data.engagementId}`, {
            headers: { Authorization: req.headers.authorization }
        });
        
        // Generate PDF and serve it directly
        const filePath = await generateRoePdf({
            roe: roeRes.data,
            engagement: engagementRes.data
        });
        
        const outputDir = path.resolve("generated");
        const fullPath = path.join(outputDir, filePath);
        
        // Send the PDF file
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'inline; filename="roe.pdf"');
        
        const fileStream = fs.createReadStream(fullPath);
        fileStream.pipe(res);
        
        // Clean up file after sending
        fileStream.on('end', () => {
            setTimeout(() => {
                if (fs.existsSync(fullPath)) {
                    fs.unlinkSync(fullPath);
                }
            }, 1000);
        });
        
    } catch (err) {
        console.error("Failed to serve PDF RoE:", err.message);
        res.status(500).json({ error: "Failed to generate PDF RoE" });
    }
};
