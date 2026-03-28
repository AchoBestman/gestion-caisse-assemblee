-- Script to reset database data without dropping tables
-- This preserves the schema but clears all records and resets ID counters

PRAGMA foreign_keys = OFF;

-- Delete data from all tables
DELETE FROM role_users;
DELETE FROM caisses;
DELETE FROM exercises;
DELETE FROM titles;
DELETE FROM users;
DELETE FROM roles;
DELETE FROM assemblies;
DELETE FROM cities;
DELETE FROM countries;

-- Reset AUTOINCREMENT counters
DELETE FROM sqlite_sequence WHERE name IN (
    'role_users', 'caisses', 'exercises', 'titles', 'users', 'roles', 'assemblies', 'cities', 'countries'
);

PRAGMA foreign_keys = ON;
VACUUM;
