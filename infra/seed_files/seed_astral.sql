-- Insert an admin user
INSERT IGNORE INTO User (id, username, name, role, passwordHash, createdAt, lastLogin)
VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'admin',
    'Administrator',
    'ADMIN',
    '$2b$10$DOHpMMZVyKtrfpBG2Qjrau6D0cWpy97/iCOvMOQIZTHyyHxO1bqPm', -- 'admin123'
    NOW(),
    NOW()
);

-- Insert customer users for each company
INSERT IGNORE INTO User (id, username, name, role, passwordHash, customerId, createdAt, lastLogin)
VALUES 
-- Acme Corporation customer user
(
    'c1111111-1111-1111-1111-111111111111',
    'acme',
    'Alice Johnson',
    'CUSTOMER',
    '$2b$10$DOHpMMZVyKtrfpBG2Qjrau6D0cWpy97/iCOvMOQIZTHyyHxO1bqPm', -- 'admin123'
    '21111111-1111-1111-1111-111111111111', -- Acme Corporation customer ID
    NOW(),
    NOW()
),
-- Stellar Cybersecurity customer user
(
    'c2222222-2222-2222-2222-222222222222',
    'stellar',
    'Clara Nguyen',
    'CUSTOMER',
    '$2b$10$DOHpMMZVyKtrfpBG2Qjrau6D0cWpy97/iCOvMOQIZTHyyHxO1bqPm', -- 'admin123'
    '32222222-2222-2222-2222-222222222222', -- Stellar Cybersecurity customer ID
    NOW(),
    NOW()
),
-- Orbit Industries customer user
(
    'c3333333-3333-3333-3333-333333333333',
    'orbit',
    'David Lee',
    'CUSTOMER',
    '$2b$10$DOHpMMZVyKtrfpBG2Qjrau6D0cWpy97/iCOvMOQIZTHyyHxO1bqPm', -- 'admin123'
    '43333333-3333-3333-3333-333333333333', -- Orbit Industries customer ID
    NOW(),
    NOW()
);