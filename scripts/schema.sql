-- Global Schema Initialization for Caisse Assemblée
-- Contains all structural migrations from database.rs

PRAGMA foreign_keys = OFF;

-- Migration 1: Base Tables
CREATE TABLE IF NOT EXISTS countries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sigle TEXT NOT NULL,
    name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    country_id INTEGER,
    FOREIGN KEY(country_id) REFERENCES countries(id)
);

CREATE TABLE IF NOT EXISTS assemblies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL,
    addresse TEXT NOT NULL,
    city_id INTEGER,
    country_id INTEGER,
    FOREIGN KEY(city_id) REFERENCES cities(id),
    FOREIGN KEY(country_id) REFERENCES countries(id)
);

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    phone TEXT,
    password TEXT NOT NULL,
    assembly_id INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS roles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS role_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role_id INTEGER,
    user_id INTEGER,
    FOREIGN KEY(role_id) REFERENCES roles(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS titles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    is_active INTEGER DEFAULT 1,
    sort_order INTEGER DEFAULT 0
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_titles_name ON titles(name);

CREATE TABLE IF NOT EXISTS exercises (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    month INTEGER NOT NULL,
    year INTEGER NOT NULL,
    libelle TEXT NOT NULL,
    assembly_id INTEGER,
    FOREIGN KEY(assembly_id) REFERENCES assemblies(id)
);

CREATE TABLE IF NOT EXISTS caisses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title_id INTEGER,
    exercise_id INTEGER,
    date TEXT NOT NULL,
    type TEXT NOT NULL, -- 'increase' or 'decrease'
    amount REAL NOT NULL,
    description TEXT,
    is_exempt INTEGER DEFAULT 0,
    percentage REAL,
    assembly_id INTEGER DEFAULT 1,
    FOREIGN KEY(title_id) REFERENCES titles(id),
    FOREIGN KEY(exercise_id) REFERENCES exercises(id)
);

-- Migration 2 & 9: Core Lookup Data
INSERT OR IGNORE INTO roles (id, slug, name) VALUES 
(1, 'root', 'Root'), 
(2, 'admin', 'Administrator'),
(3, 'user', 'Utilisateur');

INSERT OR IGNORE INTO countries (id, sigle, name) VALUES (1, 'CG', 'Congo');
INSERT OR IGNORE INTO cities (id, name, country_id) VALUES (1, 'Brazzaville', 1);
INSERT OR IGNORE INTO assemblies (id, nom, addresse, city_id, country_id) VALUES (1, 'Chateaux d''eaux', 'Brazzaville', 1, 1);

PRAGMA foreign_keys = ON;
