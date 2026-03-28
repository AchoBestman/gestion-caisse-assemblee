-- Script to reset database data
PRAGMA foreign_keys = OFF;
DELETE FROM role_users;
DELETE FROM caisses;
DELETE FROM exercises;
DELETE FROM titles;
DELETE FROM users;
DELETE FROM assemblies;
DELETE FROM cities;
DELETE FROM countries;
DELETE FROM roles;
PRAGMA foreign_keys = ON;
VACUUM;
