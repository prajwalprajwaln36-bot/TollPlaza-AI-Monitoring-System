-- Migration: Add ADMIN and OPERATOR roles and seed default users
-- File: database/migrations/add_rbac.sql

-- Ensure role column uses proper ENUM values
ALTER TABLE users
  MODIFY role ENUM('ADMIN','OPERATOR') NOT NULL DEFAULT 'OPERATOR';

-- Insert default admin and operator accounts (password hashes generated earlier)
INSERT INTO users (username, email, password, role) VALUES
  ('admin_user', 'admin@example.com', '$2b$10$hQ4DViCvFdG0YxoQYHtaIezuUzeVgHquMfQGS/u/ARhB08GxdDixm', 'ADMIN'),
  ('operator_user', 'operator@example.com', '$2b$10$RUEJQj2mkRri/VvPqlyYIu1cMEn5TupWYDotqE5eEVgpL0TkhsNVu', 'OPERATOR');
