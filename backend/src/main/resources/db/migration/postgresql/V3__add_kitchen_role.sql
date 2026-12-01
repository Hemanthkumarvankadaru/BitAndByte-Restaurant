-- Allow KITCHEN role in users table check constraint
ALTER TABLE users DROP CONSTRAINT IF EXISTS ck_users_role;
ALTER TABLE users ADD CONSTRAINT ck_users_role CHECK (role IN ('CUSTOMER', 'ADMIN', 'KITCHEN'));
