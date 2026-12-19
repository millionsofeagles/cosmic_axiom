# Customer Portal Setup

## Overview
The customer portal has been integrated into the main frontend application using a unified role-based authentication system.

## Database Migration

Run the customer user migration to update the existing User table:

```sql
-- Execute this file to add customer user support
-- File: infra/seed_files/seed_customer_users.sql

-- This will:
-- 1. Add email, customerId, isActive, updatedAt columns to User table
-- 2. Make username optional for customer users
-- 3. Add proper indexes
-- 4. Create a test customer user
```

## Test Customer Account

**Email:** `demo@techcorp.com`  
**Password:** `Demo1234!`  
**Role:** `CUSTOMER`  
**Linked to:** TechCorp Industries customer

## How to Use

### 1. Login Process
- Navigate to the login page
- Toggle between "Team Portal" (admin) and "Customer Portal"
- Enter credentials based on user type:
  - **Admin users**: username + password
  - **Customer users**: email + password

### 2. Role-Based Routing
- **Admin/Tester users** → `/dashboard` (existing admin interface)
- **Customer users** → `/portal/dashboard` (customer portal)
- Cross-access attempts automatically redirect to correct portal

### 3. Role Hierarchy
- **ADMIN**: Full system access, user management, all features
- **TESTER**: Penetration testing tools, report writing, engagement management
- **CUSTOMER**: View own engagements, download reports/RoEs, profile management (default role)
- **MANAGER**: Future enhanced customer permissions
- **AUDITOR**: Future read-only access to assessments

### 4. Customer Portal Features
- **Dashboard**: Overview of customer's engagements
- **Documents**: Access to RoEs and reports
- **Profile**: Account management and password changes

## Architecture

### Unified Authentication
- Single `User` table with `role` ENUM (`ADMIN`, `TESTER`, `CUSTOMER`, `MANAGER`, `AUDITOR`)
- Single `Token` table for all user sessions
- Customer users have `email` and `customerId` fields
- Admin/Tester users continue using `username` field
- Default role is `CUSTOMER` for new users
- Type safety with database-level ENUM constraints

### API Endpoints
- **Portal Login**: `POST /portal/login` (email/password)
- **Admin Login**: `POST /users/login` (username/password)  
- **Portal Verify**: `GET /portal/verify` (token validation)

### Frontend Integration
- Single React application with role-based routing
- Shared components and styling
- Consistent user experience across portals

## Creating Customer Users

Use the Astral service API to create new customer users:

```bash
POST /portal/users
{
  "email": "customer@company.com",
  "name": "Customer Name",
  "password": "SecurePassword123!",
  "customerId": "customer-uuid-from-forge"
}
```

## Security Features

- JWT tokens with role information
- Customer data isolation (users only see their own engagements)
- Secure document downloads with access validation
- Password change functionality
- Token revocation on logout