-- Default seed data for Caisse Assemblée
-- Use INSERT OR IGNORE to avoid errors if some core data persists

PRAGMA foreign_keys = OFF;

-- Basic setup
INSERT OR IGNORE INTO countries (id, sigle, name) VALUES (1, 'CG', 'Congo');
INSERT OR IGNORE INTO cities (id, name, country_id) VALUES (1, 'Brazzaville', 1);
INSERT OR IGNORE INTO assemblies (id, nom, addresse, city_id, country_id) VALUES (1, 'Chateaux d''eaux', 'Brazzaville', 1, 1);

-- Roles (with fixed slugs)
INSERT OR IGNORE INTO roles (slug, name) VALUES ('root', 'Root'), ('admin', 'Administrator'), ('user', 'Utilisateur');

-- Use placeholders or subqueries to ensure users are linked to roles correctly
INSERT OR IGNORE INTO users (email, full_name, phone, password, assembly_id) VALUES 
('root@localhost', 'Root User', '0123456789', 'rootpwd', 1),
('admin@localhost', 'Admin User', '0123456789', 'adminpwd', 1);

-- Link users to roles using subqueries for ID safety
INSERT OR IGNORE INTO role_users (role_id, user_id) 
SELECT r.id, u.id 
FROM roles r, users u 
WHERE r.slug = 'root' AND u.email = 'root@localhost';

INSERT OR IGNORE INTO role_users (role_id, user_id) 
SELECT r.id, u.id 
FROM roles r, users u 
WHERE r.slug = 'admin' AND u.email = 'admin@localhost';

-- Other data
INSERT OR IGNORE INTO titles (name, is_active) VALUES 
('Offrandes', 1), 
('Dîmes', 1), 
('Loyer', 1), 
('Électricité', 1), 
('Soutien', 1), 
('Entretien', 1),
('Missionnaire', 1);

PRAGMA foreign_keys = ON;
