-- DevMatrix database schema
-- Run with: mysql -u root -p < schema.sql   (or `SOURCE schema.sql;` from the mysql client)

CREATE DATABASE IF NOT EXISTS devmatrix CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE devmatrix;

-- ---------------------------------------------------------------------------
-- users
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  password VARCHAR(255) NULL,
  provider ENUM('local', 'google', 'facebook', 'apple') NOT NULL DEFAULT 'local',
  provider_id VARCHAR(191) NULL,
  avatar_url VARCHAR(500) NULL,
  phone VARCHAR(30) NULL,
  role ENUM('client', 'admin') NOT NULL DEFAULT 'client',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_provider (provider, provider_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- services
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS services (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  description TEXT NULL,
  base_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  category VARCHAR(100) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_services_title (title)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- orders
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_id INT NOT NULL,
  service_type VARCHAR(100) NOT NULL, -- e.g. 'New Website', 'Existing Changes', 'Admin Panel', 'CRM'
  project_details TEXT NOT NULL,
  budget DECIMAL(10, 2) NULL,
  status ENUM(
    'Pending',
    'Approved',
    'In Progress',
    'Awaiting Requirements',
    'In Revision',
    'Completed',
    'Cancelled'
  ) NOT NULL DEFAULT 'Pending',
  progress_percentage INT NOT NULL DEFAULT 0,
  admin_notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_client FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_orders_progress CHECK (progress_percentage BETWEEN 0 AND 100)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- order_milestones
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS order_milestones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  status_title VARCHAR(150) NOT NULL,
  description TEXT NULL,
  progress_percentage INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_milestones_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT chk_milestones_progress CHECK (progress_percentage BETWEEN 0 AND 100)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- invoices
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS invoices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  payoneer_link VARCHAR(500) NULL,
  status ENUM('Unpaid', 'Paid') NOT NULL DEFAULT 'Unpaid',
  issued_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_invoices_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- order_revisions
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS order_revisions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  client_feedback TEXT NOT NULL,
  attachment_path VARCHAR(500) NULL,
  status ENUM('Requested', 'In Progress', 'Resolved') NOT NULL DEFAULT 'Requested',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_revisions_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- order_deliverables (supports the "secure deliverables download vault")
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS order_deliverables (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_deliverables_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- contact_messages (public "Contact us" form submissions)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contact_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(191) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- reviews (public testimonials, managed from the admin dashboard)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_name VARCHAR(150) NOT NULL,
  service_type VARCHAR(100) NULL,
  rating TINYINT NOT NULL DEFAULT 5,
  review_text TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- Seed data
-- ---------------------------------------------------------------------------
INSERT INTO services (title, description, base_price, category) VALUES
  ('New Website', 'Custom-built website from scratch, fully responsive.', 500.00, 'Web Development'),
  ('Existing Website Changes', 'Updates, fixes, or feature additions to an existing site.', 150.00, 'Web Development'),
  ('Admin Panel', 'Custom admin dashboard for managing your application data.', 400.00, 'Admin Panel'),
  ('CRM System', 'Customer relationship management system tailored to your workflow.', 700.00, 'CRM')
ON DUPLICATE KEY UPDATE title = VALUES(title);

-- Placeholder testimonials so the /reviews page isn't empty on first run.
-- These are NOT real client quotes — replace or delete them from the admin
-- dashboard once you have genuine reviews to publish. Shipping these as-is
-- to real visitors would misrepresent them as real feedback.
INSERT INTO reviews (client_name, service_type, rating, review_text) VALUES
  ('Sample Client — replace me', 'New Website', 5, 'This is placeholder review text. Add your real client testimonials from the admin dashboard before launch.'),
  ('Sample Client — replace me', 'CRM System', 5, 'This is placeholder review text. Add your real client testimonials from the admin dashboard before launch.'),
  ('Sample Client — replace me', 'Admin Panel', 4, 'This is placeholder review text. Add your real client testimonials from the admin dashboard before launch.');

-- Default admin account (password: 'ChangeMe123!' hashed with bcrypt, cost 10)
-- Change this password after your first login, or replace the hash by generating
-- your own with bcrypt before using in production.
INSERT INTO users (name, email, password, provider, role) VALUES
  ('DevMatrix Admin', 'admin@devmatrix.local', '$2b$10$l3NCt.GhcU5g45z9AITzlO8xgok6mif3KwZItvMucuR7FrYaYCUUO', 'local', 'admin')
ON DUPLICATE KEY UPDATE email = VALUES(email);
