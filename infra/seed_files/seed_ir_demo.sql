-- =====================================================
-- Incident Response Demo Seed Data
-- =====================================================
-- Prerequisites: Run after seed_forge.sql (needs customers)
-- Creates a demo IR engagement for Acme Corp with:
--   - RANSOMWARE incident at CONTAINMENT phase
--   - 8 timeline events
--   - 5 IOCs
--   - 3 affected systems
--   - 5 response actions
--   - 3 evidence records

-- Use the first customer from the customers table
SET @customerId = (SELECT id FROM Customer LIMIT 1);

-- Create the IR engagement
SET @engagementId = UUID();
INSERT INTO Engagement (id, name, description, startDate, endDate, status, type, methodology, complianceFrameworks, riskTolerance, businessCriticalHours, criticalSystems, previousEngagements, budgetHours, maxConcurrentTesters, customerId, createdAt, updatedAt)
VALUES (
    @engagementId,
    'Acme Corp Ransomware Response',
    'Critical ransomware incident affecting file servers and domain controllers. LockBit 3.0 variant detected by EDR on 2026-02-15.',
    '2026-02-15 03:45:00',
    NULL,
    'ACTIVE',
    'INCIDENT_RESPONSE',
    'BLACK_BOX',
    '["HIPAA", "SOC 2"]',
    'CRITICAL',
    NULL,
    '["DC01", "FS01", "FS02"]',
    '[]',
    NULL,
    NULL,
    @customerId,
    NOW(),
    NOW()
);

-- Create the Incident record
SET @incidentId = UUID();
INSERT INTO Incident (id, engagementId, classification, severity, phase, detectedAt, detectionMethod, reportedBy, initialVector, threatActor, affectedBusinessUnits, dataTypesAtRisk, estimatedRecords, regulatoryNotification, notificationDeadline, containedAt, eradicatedAt, recoveredAt, closedAt, createdAt, updatedAt)
VALUES (
    @incidentId,
    @engagementId,
    'RANSOMWARE',
    'P1',
    'CONTAINMENT',
    '2026-02-15 03:45:00',
    'EDR alert - CrowdStrike Falcon detected LockBit 3.0 encryption behavior',
    'SOC Analyst - Sarah Chen',
    'Phishing email with malicious macro attachment',
    'LockBit 3.0 Affiliate',
    '["Finance", "Human Resources", "IT Operations"]',
    '["PII", "PHI", "Financial Records", "Employee Records"]',
    45000,
    '{"required": true, "authority": "HHS OCR", "submitted": false}',
    '2026-03-17 00:00:00',
    '2026-02-15 08:30:00',
    NULL,
    NULL,
    NULL,
    NOW(),
    NOW()
);

-- =====================================================
-- Timeline Events (8 events)
-- =====================================================

INSERT INTO TimelineEvent (id, incidentId, occurredAt, eventType, title, description, source, artifacts, createdAt, updatedAt) VALUES
(UUID(), @incidentId, '2026-02-14 14:23:00', 'INITIAL_ACCESS', 'Phishing email received by HR staff',
 'Employee in HR department received email with subject "Updated Benefits Package" containing malicious Word document with embedded macro.',
 'Email Gateway Logs', '["email_sample_001.eml"]', NOW(), NOW()),

(UUID(), @incidentId, '2026-02-14 14:31:00', 'EXECUTION', 'Malicious macro executed on HR-WS-042',
 'User opened the Word document and enabled macros. PowerShell download cradle executed, pulling second-stage payload from compromised WordPress site.',
 'EDR - CrowdStrike', '["process_tree_hr_ws_042.json"]', NOW(), NOW()),

(UUID(), @incidentId, '2026-02-14 16:15:00', 'LATERAL_MOVEMENT', 'Lateral movement to file server FS01',
 'Attacker used stolen credentials from HR workstation to authenticate to FS01 via SMB. Mimikatz detected in memory.',
 'EDR - CrowdStrike', '[]', NOW(), NOW()),

(UUID(), @incidentId, '2026-02-14 22:00:00', 'PERSISTENCE', 'Scheduled task created on DC01',
 'Persistence mechanism established via scheduled task "WindowsUpdateCheck" on domain controller DC01. Task executes encoded PowerShell.',
 'Windows Event Logs', '["dc01_scheduled_tasks.xml"]', NOW(), NOW()),

(UUID(), @incidentId, '2026-02-15 02:30:00', 'EXFILTRATION', 'Data staged for exfiltration',
 'Large volume of data (estimated 12GB) staged in C:\\Windows\\Temp on FS01. Evidence of rclone.exe usage for cloud upload to Mega.nz.',
 'Network Monitoring', '["netflow_exfil_evidence.pcap"]', NOW(), NOW()),

(UUID(), @incidentId, '2026-02-15 03:45:00', 'DETECTION', 'EDR alert triggered - ransomware encryption detected',
 'CrowdStrike Falcon generated critical alert for ransomware behavior on FS01. Mass file encryption detected with .lockbit extension.',
 'CrowdStrike Falcon', '["falcon_alert_001.json"]', NOW(), NOW()),

(UUID(), @incidentId, '2026-02-15 04:15:00', 'COMMUNICATION', 'IR team activated and client notified',
 'Cosmic Axiom IR team lead contacted. Client CISO and IT Director briefed. War room established.',
 'IR Team', '[]', NOW(), NOW()),

(UUID(), @incidentId, '2026-02-15 08:30:00', 'CONTAINMENT_ACTION', 'Network isolation of affected systems',
 'FS01, FS02, and HR-WS-042 isolated from network via switch port shutdown. DC01 isolated but kept running for forensic collection. VPN access temporarily suspended.',
 'IR Team', '["network_isolation_log.txt"]', NOW(), NOW());

-- =====================================================
-- Indicators of Compromise (5 IOCs)
-- =====================================================

INSERT INTO IncidentIOC (id, incidentId, type, value, description, source, confidence, status, mitreTactic, mitreTechnique, createdAt, updatedAt) VALUES
(UUID(), @incidentId, 'IP_ADDRESS', '185.220.101.45',
 'C2 server used for second-stage payload delivery and command and control communications.',
 'Network Logs', 'HIGH', 'ACTIVE', 'TA0011', 'T1071.001', NOW(), NOW()),

(UUID(), @incidentId, 'FILE_HASH_SHA256', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
 'LockBit 3.0 ransomware binary recovered from FS01.',
 'Malware Analysis', 'HIGH', 'MITIGATED', 'TA0040', 'T1486', NOW(), NOW()),

(UUID(), @incidentId, 'DOMAIN', 'update-service-cdn.xyz',
 'Domain used for payload hosting on compromised WordPress site.',
 'DNS Logs', 'HIGH', 'ACTIVE', 'TA0001', 'T1566.001', NOW(), NOW()),

(UUID(), @incidentId, 'FILE_HASH_MD5', 'a1b2c3d4e5f6789012345678abcdef90',
 'Malicious Word document hash from phishing email attachment.',
 'Email Gateway', 'HIGH', 'MITIGATED', 'TA0001', 'T1566.001', NOW(), NOW()),

(UUID(), @incidentId, 'IP_ADDRESS', '91.243.44.172',
 'Secondary C2 IP observed in network traffic from DC01.',
 'SIEM Correlation', 'MEDIUM', 'ACTIVE', 'TA0011', 'T1071.001', NOW(), NOW());

-- =====================================================
-- Affected Systems (3 systems)
-- =====================================================

INSERT INTO IRAffectedSystem (id, incidentId, identifier, systemType, impactType, containmentStatus, recoveryStatus, evidenceCollected, forensicImage, notes, createdAt, updatedAt) VALUES
(UUID(), @incidentId, 'FS01 (10.10.1.50)',
 'File Server - Windows Server 2019',
 'ENCRYPTED', 'FULLY_CONTAINED', 'NOT_STARTED',
 true, true,
 'Primary file server. ~2TB of data encrypted. Forensic image acquired before isolation. Ransom note found at C:\\lockbit_readme.txt.',
 NOW(), NOW()),

(UUID(), @incidentId, 'DC01 (10.10.1.10)',
 'Domain Controller - Windows Server 2022',
 'COMPROMISED', 'ISOLATED', 'NOT_STARTED',
 true, false,
 'Domain controller compromised via lateral movement. Scheduled task persistence found. Active Directory may be compromised - full audit required.',
 NOW(), NOW()),

(UUID(), @incidentId, 'HR-WS-042 (10.10.5.42)',
 'Workstation - Windows 11',
 'COMPROMISED', 'FULLY_CONTAINED', 'IN_PROGRESS',
 true, true,
 'Initial infection point. Phishing email opened here. Memory dump captured. Being rebuilt from clean image.',
 NOW(), NOW());

-- =====================================================
-- Response Actions (5 actions)
-- =====================================================

INSERT INTO ResponseAction (id, incidentId, actionType, title, description, target, assignedTo, status, priority, completedAt, verifiedAt, notes, createdAt, updatedAt) VALUES
(UUID(), @incidentId, 'ISOLATE', 'Network isolation of affected systems',
 'Isolate FS01, FS02, DC01, and HR-WS-042 from production network to prevent further lateral movement.',
 'FS01, FS02, DC01, HR-WS-042', 'Mike Rodriguez',
 'COMPLETED', 'CRITICAL',
 '2026-02-15 08:30:00', '2026-02-15 09:00:00',
 'Switch port shutdown completed. Verified no network connectivity from affected systems.',
 NOW(), NOW()),

(UUID(), @incidentId, 'BLOCK_IP', 'Block C2 IP addresses at firewall',
 'Block all inbound and outbound traffic to/from identified C2 IP addresses at perimeter firewall.',
 '185.220.101.45, 91.243.44.172', 'Jennifer Park',
 'COMPLETED', 'CRITICAL',
 '2026-02-15 05:00:00', NULL,
 'Firewall rules added to Palo Alto. Need to verify on all egress points.',
 NOW(), NOW()),

(UUID(), @incidentId, 'RESET_CREDENTIALS', 'Enterprise-wide password reset',
 'Reset all domain user passwords and service account credentials. Rotate Kerberos keys (krbtgt twice).',
 'Active Directory', 'Sarah Chen',
 'IN_PROGRESS', 'HIGH',
 NULL, NULL,
 'Starting with privileged accounts. Full domain password reset scheduled for maintenance window.',
 NOW(), NOW()),

(UUID(), @incidentId, 'FORENSIC_COLLECTION', 'Collect forensic images and memory dumps',
 'Acquire forensic disk images and memory dumps from all affected systems before remediation.',
 'FS01, DC01, HR-WS-042', 'Alex Kim',
 'COMPLETED', 'HIGH',
 '2026-02-15 12:00:00', NULL,
 'FS01 and HR-WS-042 imaged. DC01 memory dump captured. Images stored in evidence locker.',
 NOW(), NOW()),

(UUID(), @incidentId, 'REBUILD', 'Rebuild affected workstation from clean image',
 'Wipe and rebuild HR-WS-042 from known-good corporate image. Restore user data from backup.',
 'HR-WS-042', 'Mike Rodriguez',
 'PLANNED', 'MEDIUM',
 NULL, NULL,
 'Waiting for forensic image completion before rebuild. Clean image prepared.',
 NOW(), NOW());

-- =====================================================
-- Evidence (3 records)
-- =====================================================

INSERT INTO Evidence (id, incidentId, type, name, description, collectedAt, collectedBy, storageLocation, hash, chainOfCustody, notes, createdAt, updatedAt) VALUES
(UUID(), @incidentId, 'DISK_IMAGE', 'FS01-full-disk-image.E01',
 'Full disk forensic image of FS01 file server. EnCase E01 format. Contains encrypted files and ransomware artifacts.',
 '2026-02-15 10:30:00', 'Alex Kim',
 'Evidence Locker A - Shelf 3', 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6abcd',
 '[{"timestamp": "2026-02-15T10:30:00Z", "handler": "Alex Kim", "action": "Acquired", "location": "Server Room B"}, {"timestamp": "2026-02-15T11:00:00Z", "handler": "Alex Kim", "action": "Transported to evidence storage", "location": "Evidence Locker A"}]',
 'Image verified with SHA-256 hash. Write blocker used during acquisition.',
 NOW(), NOW()),

(UUID(), @incidentId, 'MEMORY_DUMP', 'DC01-memory-20260215.raw',
 'Full memory dump of DC01 domain controller. Captured via WinPMEM. Contains running processes, network connections, and potential malware in memory.',
 '2026-02-15 07:45:00', 'Alex Kim',
 'Evidence Server - /cases/acme-ir-2026/memory/', 'b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6abcdef',
 '[{"timestamp": "2026-02-15T07:45:00Z", "handler": "Alex Kim", "action": "Acquired via WinPMEM", "location": "Server Room A"}]',
 '16GB memory dump. Volatility analysis pending. Mimikatz artifacts expected.',
 NOW(), NOW()),

(UUID(), @incidentId, 'MALWARE_SAMPLE', 'lockbit3_sample.bin',
 'LockBit 3.0 ransomware binary recovered from FS01 temp directory. Packed with UPX. Submitted to sandbox for analysis.',
 '2026-02-15 09:00:00', 'Jennifer Park',
 'Malware Analysis Lab - Isolated VM', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
 '[{"timestamp": "2026-02-15T09:00:00Z", "handler": "Jennifer Park", "action": "Extracted from FS01", "location": "Remote analysis"}, {"timestamp": "2026-02-15T09:30:00Z", "handler": "Jennifer Park", "action": "Submitted to sandbox", "location": "Malware Analysis Lab"}]',
 'Sample detonated in sandbox. Confirms LockBit 3.0 variant. IOCs extracted and added to incident.',
 NOW(), NOW());
