import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

const globalDb = globalThis;
const dbName = process.env.DB_NAME || 'uwahco';
if (!/^[a-zA-Z0-9_]+$/.test(dbName)) throw new Error('DB_NAME contains invalid characters.');

async function initializeDatabase() {
  const config = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: Number(process.env.DB_PORT || 3306),
    connectTimeout: 10000,
    ...(process.env.DB_SSL === 'true' ? { ssl: { minVersion: 'TLSv1.2' } } : {}),
  };

  // In local development, create the default database if it is missing.
  // Hosted providers should set DB_NAME to the database they provisioned.
  if (!process.env.DB_NAME) {
    const connection = await mysql.createConnection(config);
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await connection.end();
  }

  const pool = mysql.createPool({
    ...config,
    database: dbName,
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 5),
    maxIdle: 5,
    idleTimeout: 60000,
  });

  await pool.query(`CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('member','admin') DEFAULT 'member',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(100) NOT NULL,
    price DECIMAL(12,2) NOT NULL,
    size VARCHAR(50),
    condition_text VARCHAR(100),
    description TEXT,
    image VARCHAR(255),
    stock INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_code VARCHAR(30) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT DEFAULT 1,
    total DECIMAL(12,2) NOT NULL,
    payment_method VARCHAR(30) DEFAULT 'COD',
    payment_status ENUM('pending','demo_paid','refunded') DEFAULT 'pending',
    customer_name VARCHAR(100),
    phone VARCHAR(30),
    address TEXT,
    note TEXT,
    status ENUM('pending','confirmed','completed','cancelled') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  )`);

  const [paymentMethodColumn] = await pool.query("SHOW COLUMNS FROM orders LIKE 'payment_method'");
  if (!paymentMethodColumn.length) {
    await pool.query("ALTER TABLE orders ADD COLUMN payment_method VARCHAR(30) DEFAULT 'COD' AFTER total, ADD COLUMN payment_status ENUM('pending','demo_paid','refunded') DEFAULT 'pending' AFTER payment_method");
  }

  if (process.env.ADMIN_PASSWORD) {
    const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
    await pool.query(
      "INSERT INTO users (name,email,password,role) VALUES (?, 'admin', ?, 'admin') ON DUPLICATE KEY UPDATE password=VALUES(password), role='admin'",
      ['Administrator', hash],
    );
  }

  const [productCount] = await pool.query('SELECT COUNT(*) AS total FROM products');
  if (Number(productCount[0].total) === 0) {
    await pool.query(`INSERT INTO products (name,category,price,size,condition_text,description,stock) VALUES
      ('Vintage Denim Jacket','Jaket',185000,'XL','Like 90% - Bahan tebal','Jaket denim vintage dengan kondisi sangat baik. 1 of 1.',1),
      ('Boxy Flannel Shirt','Kemeja',95000,'L','Like 85% - Asli','Kemeja flannel warna earthy, cutting boxy nyaman dipakai.',1),
      ('Classic Grey Sweater','Sweater',125000,'M','Like 90% - Hangat','Sweater rajut abu-abu, lembut dan hangat untuk harian.',1),
      ('Retro Sneakers','Sepatu',220000,'42','Like 85% - Mulus','Sneakers retro dengan outsole original dan sol masih kuat.',1),
      ('Cargo Pants Olive','Celana',145000,'32','Like 90% - Original','Celana cargo fitting nyaman dengan beberapa kantong fungsional.',1),
      ('Minimal Cream Hoodie','Hoodie',165000,'L','Like 95% - Tebal','Hoodie premium cream dengan interior lembut dan tidak gerah.',1)`);
  }

  return pool;
}

export async function getDbPool() {
  if (!globalDb.__uwahcoDbPromise) {
    globalDb.__uwahcoDbPromise = initializeDatabase().catch((error) => {
      globalDb.__uwahcoDbPromise = null;
      throw error;
    });
  }
  return globalDb.__uwahcoDbPromise;
}
