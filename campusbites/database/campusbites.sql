-- CampusBites database
DROP DATABASE IF EXISTS campusbites;
CREATE DATABASE campusbites;
USE campusbites;

CREATE TABLE users (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('student', 'vendor', 'admin') NOT NULL DEFAULT 'student',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE vendors (
  vendor_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  stall_name VARCHAR(100) NOT NULL,
  location VARCHAR(100),
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE menu_items (
  item_id INT AUTO_INCREMENT PRIMARY KEY,
  vendor_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255),
  price DECIMAL(6,2) NOT NULL,
  available BOOLEAN DEFAULT TRUE,
  FOREIGN KEY (vendor_id) REFERENCES vendors(vendor_id)
);

CREATE TABLE orders (
  order_id INT AUTO_INCREMENT PRIMARY KEY,
  order_ref VARCHAR(20) NOT NULL UNIQUE,
  user_id INT NOT NULL,
  vendor_id INT NOT NULL,
  total_amount DECIMAL(8,2) NOT NULL,
  status ENUM('PENDING_PAYMENT', 'PAID', 'PREPARING', 'READY', 'COLLECTED', 'CANCELLED', 'REFUNDED')
    NOT NULL DEFAULT 'PENDING_PAYMENT',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id),
  FOREIGN KEY (vendor_id) REFERENCES vendors(vendor_id)
);

CREATE TABLE order_items (
  order_item_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  item_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(6,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(order_id),
  FOREIGN KEY (item_id) REFERENCES menu_items(item_id)
);

-- planned for week 7 onwards, one order can have many payment attempts
CREATE TABLE payments (
  payment_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  provider_ref VARCHAR(100),
  amount DECIMAL(8,2) NOT NULL,
  method VARCHAR(30) NOT NULL,
  status ENUM('APPROVED', 'PENDING', 'DECLINED', 'REFUNDED') NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(order_id)
);

-- test data
INSERT INTO vendors (stall_name, location) VALUES
('Chicken Rice Stall', 'Food Court 1'),
('Mala Hotpot', 'Food Court 1'),
('Western Delights', 'Food Court 2');

INSERT INTO menu_items (vendor_id, name, description, price) VALUES
(1, 'Roasted Chicken Rice', 'Roasted chicken with fragrant rice', 3.50),
(1, 'Steamed Chicken Rice', 'Steamed chicken with fragrant rice', 3.50),
(1, 'Extra Egg', 'Braised egg', 0.80),
(2, 'Mala Xiang Guo (Small)', 'Choose your spice level at the stall', 6.00),
(2, 'Mala Xiang Guo (Large)', 'Choose your spice level at the stall', 9.00),
(3, 'Chicken Chop', 'With fries and coleslaw', 6.50),
(3, 'Fish and Chips', 'Battered dory with fries', 6.00),
(3, 'Aglio Olio', 'Spaghetti with garlic and chilli', 5.00);
