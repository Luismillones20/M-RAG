-- Demo data for the DemoRoleSwitcher (frontend/components/DemoRoleSwitcher.tsx).
-- NOT for production: fixed password "demo1234" for all three accounts.
-- Purpose: let a portfolio viewer switch roles and see RBAC filter search
-- results live, without creating real accounts.
--
-- IDs must be real v4 UUIDs — class-validator's @IsUUID() rejects the nil
-- UUID (all zeros) since its version nibble isn't 1-5.

INSERT INTO companies (id, name)
VALUES ('4a3e717e-fefc-4535-ac28-28f516f41154', 'Acme Demo Corp')
ON CONFLICT (id) DO NOTHING;

INSERT INTO roles (id, company_id, name, description) VALUES
  ('e5404e59-3b25-44d1-9fe0-60822870b542', '4a3e717e-fefc-4535-ac28-28f516f41154', 'ceo', 'Acceso a documentos asignados (ejecutivo)'),
  ('efb1668e-57ef-4415-8b17-3f43178bdccc', '4a3e717e-fefc-4535-ac28-28f516f41154', 'hr_manager', 'Acceso a documentos asignados (RRHH)'),
  ('3caace93-ea3c-4dbf-bf93-4fb6b09b798d', '4a3e717e-fefc-4535-ac28-28f516f41154', 'employee', 'Acceso a documentos asignados (empleado)'),
  ('7f4f2d9a-3d2e-4e35-9f6a-2f8d7d2a1c11', '4a3e717e-fefc-4535-ac28-28f516f41154', 'admin', 'Administrador: ingesta y trazabilidad')
ON CONFLICT (id) DO NOTHING;

-- password for all: "demo1234" (bcrypt, cost 10)
INSERT INTO users (id, company_id, email, password_hash, role_id) VALUES
  ('e4023897-6561-46e5-bcfb-d3c3dd32743e', '4a3e717e-fefc-4535-ac28-28f516f41154', 'demo-ceo@acme.test', '$2a$10$/AScmdwxLiE7iMBjPGV83eSSeXLuh7w1z1c.mZO.X9CeWFSXRX6K6', 'e5404e59-3b25-44d1-9fe0-60822870b542'),
  ('e835129b-5276-4296-affa-32a92fdce9ee', '4a3e717e-fefc-4535-ac28-28f516f41154', 'demo-hr@acme.test', '$2a$10$/AScmdwxLiE7iMBjPGV83eSSeXLuh7w1z1c.mZO.X9CeWFSXRX6K6', 'efb1668e-57ef-4415-8b17-3f43178bdccc'),
  ('97005936-559a-4e8b-9aa2-5e923953f765', '4a3e717e-fefc-4535-ac28-28f516f41154', 'demo-employee@acme.test', '$2a$10$/AScmdwxLiE7iMBjPGV83eSSeXLuh7w1z1c.mZO.X9CeWFSXRX6K6', '3caace93-ea3c-4dbf-bf93-4fb6b09b798d'),
  ('a1b2c3d4-1111-4222-8333-444455556666', '4a3e717e-fefc-4535-ac28-28f516f41154', 'demo-admin@acme.test', '$2a$10$/AScmdwxLiE7iMBjPGV83eSSeXLuh7w1z1c.mZO.X9CeWFSXRX6K6', '7f4f2d9a-3d2e-4e35-9f6a-2f8d7d2a1c11')
ON CONFLICT (id) DO NOTHING;

-- Three documents with different visibility, so switching roles visibly changes search results:
INSERT INTO documents (id, company_id, title, file_path, file_size, mime_type, is_latest, uploaded_by) VALUES
  ('e92ee00c-955c-4ce4-a31a-ba39a5cb17be', '4a3e717e-fefc-4535-ac28-28f516f41154', 'Company Handbook', 's3://demo/handbook.pdf', 102400, 'application/pdf', true, 'e4023897-6561-46e5-bcfb-d3c3dd32743e'),
  ('210d8aeb-9b2d-4266-a2cf-52259e75f4f8', '4a3e717e-fefc-4535-ac28-28f516f41154', 'Salary Bands 2026', 's3://demo/salary-bands.pdf', 51200, 'application/pdf', true, 'e835129b-5276-4296-affa-32a92fdce9ee'),
  ('8920b10b-d638-4fdc-88ec-40fc0014600a', '4a3e717e-fefc-4535-ac28-28f516f41154', 'Board Meeting Minutes Q2', 's3://demo/board-minutes.pdf', 76800, 'application/pdf', true, 'e4023897-6561-46e5-bcfb-d3c3dd32743e')
ON CONFLICT (id) DO NOTHING;

-- Handbook: everyone. Salary Bands: hr_manager + ceo. Board Minutes: ceo only.
INSERT INTO document_permissions (document_id, role_id) VALUES
  ('e92ee00c-955c-4ce4-a31a-ba39a5cb17be', 'e5404e59-3b25-44d1-9fe0-60822870b542'),
  ('e92ee00c-955c-4ce4-a31a-ba39a5cb17be', 'efb1668e-57ef-4415-8b17-3f43178bdccc'),
  ('e92ee00c-955c-4ce4-a31a-ba39a5cb17be', '3caace93-ea3c-4dbf-bf93-4fb6b09b798d'),
  ('210d8aeb-9b2d-4266-a2cf-52259e75f4f8', 'e5404e59-3b25-44d1-9fe0-60822870b542'),
  ('210d8aeb-9b2d-4266-a2cf-52259e75f4f8', 'efb1668e-57ef-4415-8b17-3f43178bdccc'),
  ('8920b10b-d638-4fdc-88ec-40fc0014600a', 'e5404e59-3b25-44d1-9fe0-60822870b542')
ON CONFLICT (document_id, role_id) DO NOTHING;
