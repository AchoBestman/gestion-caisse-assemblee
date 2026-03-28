use tauri_plugin_sql::{Migration, MigrationKind};

pub fn get_migrations() -> Vec<Migration> {
    vec![
        Migration {
            version: 1,
            description: "create tables",
            sql: r#"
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
                    password TEXT NOT NULL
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
                    name TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS caisses (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title_id INTEGER,
                    date TEXT NOT NULL,
                    type TEXT NOT NULL, -- 'increase' or 'decrease'
                    amount REAL NOT NULL,
                    FOREIGN KEY(title_id) REFERENCES titles(id)
                );
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "seed initial data",
            sql: r#"
                INSERT INTO countries (sigle, name) VALUES ('CG', 'Congo');
                INSERT INTO cities (name, country_id) VALUES ('Brazzaville', 1);
                INSERT INTO roles (slug, name) VALUES ('root', 'Root'), ('admin', 'Administrator');
                INSERT INTO users (email, full_name, phone, password) VALUES ('root@localhost', 'Root User', '0123456789', 'rootpwd'), ('admin@localhost', 'Admin User', '0123456789', 'adminpwd');
                INSERT INTO role_users (role_id, user_id) VALUES (1, 1), (2, 2);
                INSERT INTO assemblies (nom, addresse, city_id, country_id) VALUES ('Chateaux d''eaux', 'Brazzaville', 1, 1);
                INSERT INTO titles (name) VALUES ('Offrandes'), ('Dîmes'), ('Loyer'), ('Électricité'), ('Soutien'), ('Entretien');
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 3,
            description: "add unique index to titles",
            sql: "CREATE UNIQUE INDEX IF NOT EXISTS idx_titles_name ON titles(name);",
            kind: MigrationKind::Up,
        },
        Migration {
            version: 4,
            description: "add is_exempt to caisses",
            sql: "ALTER TABLE caisses ADD COLUMN is_exempt INTEGER DEFAULT 0;",
            kind: MigrationKind::Up,
        },
        Migration {
            version: 5,
            description: "add percentage to caisses",
            sql: "ALTER TABLE caisses ADD COLUMN percentage REAL;",
            kind: MigrationKind::Up,
        },
        Migration {
            version: 6,
            description: "add is_active to titles",
            sql: "ALTER TABLE titles ADD COLUMN is_active INTEGER DEFAULT 1;",
            kind: MigrationKind::Up,
        },
        Migration {
            version: 7,
            description: "add assembly_id to caisses and users",
            sql: r#"
                ALTER TABLE caisses ADD COLUMN assembly_id INTEGER DEFAULT 1;
                ALTER TABLE users ADD COLUMN assembly_id INTEGER DEFAULT 1;
                -- Ensure the default assembly exists (provided by migration 2)
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 8,
            description: "create exercises table and link to caisses",
            sql: r#"
                CREATE TABLE IF NOT EXISTS exercises (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    month INTEGER NOT NULL,
                    year INTEGER NOT NULL,
                    libelle TEXT NOT NULL,
                    assembly_id INTEGER,
                    FOREIGN KEY(assembly_id) REFERENCES assemblies(id)
                );
                ALTER TABLE caisses ADD COLUMN exercise_id INTEGER;
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 9,
            description: "add user role",
            sql: "INSERT OR IGNORE INTO roles (slug, name) VALUES ('user', 'Utilisateur');",
            kind: MigrationKind::Up,
        },
        Migration {
            version: 10,
            description: "add description to caisses",
            sql: "ALTER TABLE caisses ADD COLUMN description TEXT;",
            kind: MigrationKind::Up,
        },
        Migration {
            version: 11,
            description: "add sort_order to titles",
            sql: "ALTER TABLE titles ADD COLUMN sort_order INTEGER DEFAULT 0;",
            kind: MigrationKind::Up,
        },
    ]
}
