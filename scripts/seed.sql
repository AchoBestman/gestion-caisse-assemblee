-- Default seed data for Caisse Assemblée
INSERT OR IGNORE INTO countries (sigle, name) VALUES ('CG', 'Congo');
INSERT OR IGNORE INTO cities (name, country_id) VALUES ('Brazzaville', 1);
INSERT OR IGNORE INTO roles (slug, name) VALUES ('root', 'Root'), ('admin', 'Administrator');
INSERT OR IGNORE INTO users (email, full_name, phone, password, assembly_id) VALUES ('root@localhost', 'Root User', '0123456789', 'rootpwd', 1), ('admin@localhost', 'Admin User', '0123456789', 'adminpwd', 1);
INSERT OR IGNORE INTO role_users (role_id, user_id) VALUES (1, 1), (2, 2);
INSERT OR IGNORE INTO assemblies (nom, addresse, city_id, country_id) VALUES ('Chateaux d''eaux', 'Brazzaville', 1, 1);
INSERT OR IGNORE INTO titles (name, is_active) VALUES 
('Offrandes', 1), 
('Dîmes', 1), 
('Loyer', 1), 
('Électricité', 1), 
('Soutien', 1), 
('Entretien', 1),
('Missionnaire', 1);
