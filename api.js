require('dotenv').config();
const express = require('express');
const session = require('express-session');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const path = require('node:path');

const app = express();
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
const WHATSAPP = process.env.WHATSAPP_NUMBER || '6282249085969';
const uploadDirectory = path.join(__dirname, 'public/uploads');
const imageExtensions = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const imageContentTypes = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const useEdgeOneBlob = process.env.EDGEONE_BLOB_ENABLED === 'true';
let blobStorePromise;
let pool;
let dbAvailable = false;
let databaseInitialization;

const allowedOrigin = process.env.FRONTEND_URL;
function isAllowedOrigin(origin, req) {
  const requestOrigin = `${req.protocol}://${req.get('host')}`;
  return origin === requestOrigin || origin === allowedOrigin ||
    (process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin));
}
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && isAllowedOrigin(origin, req)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(origin && !isAllowedOrigin(origin, req) ? 403 : 204);
  if (origin && ['POST', 'PATCH', 'DELETE'].includes(req.method) && !isAllowedOrigin(origin, req)) {
    return res.status(403).json({ error: 'Origin tidak diizinkan.' });
  }
  next();
});
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(session({
  name: 'uwahco.sid',
  secret: process.env.SESSION_SECRET || 'uwahco-local-secret-change-before-deploying',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 24 * 7,
    sameSite: process.env.COOKIE_SAME_SITE || 'lax',
    secure: process.env.NODE_ENV === 'production'
  }
}));

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => Object.hasOwn(imageExtensions, file.mimetype)
    ? cb(null, true)
    : cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname)),
  limits: { fileSize: 5 * 1024 * 1024 }
});

function getBlobStore() {
  if (!blobStorePromise) {
    blobStorePromise = import('@edgeone/pages-blob').then(({ getStore }) =>
      getStore(process.env.EDGEONE_BLOB_STORE || 'uwahco-product-images'));
  }
  return blobStorePromise;
}

function isValidImageBuffer(buffer, mimeType) {
  if (mimeType === 'image/jpeg') return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimeType === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mimeType === 'image/webp') return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  return false;
}

async function saveProductImage(file, filename) {
  if (useEdgeOneBlob) {
    const store = await getBlobStore();
    await store.set(`products/${filename}`, file.buffer);
    return;
  }
  await fs.mkdir(uploadDirectory, { recursive: true });
  await fs.writeFile(path.join(uploadDirectory, filename), file.buffer, { flag: 'wx' });
}

async function getProductImage(filename) {
  if (useEdgeOneBlob) {
    const store = await getBlobStore();
    const image = await store.get(`products/${filename}`, { type: 'arrayBuffer' });
    return image ? Buffer.from(image) : null;
  }
  try { return await fs.readFile(path.join(uploadDirectory, filename)); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

async function initDatabase() {
  const config = {
    host: process.env.DB_HOST || 'localhost', user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '', port: Number(process.env.DB_PORT || 3306)
  };
  const connection = await mysql.createConnection({ ...config, multipleStatements: true });
  await connection.query('CREATE DATABASE IF NOT EXISTS uwahco CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
  await connection.end();
  pool = mysql.createPool({ ...config, database: 'uwahco', waitForConnections: true, connectionLimit: 10 });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(150) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL, role ENUM('member','admin') DEFAULT 'member', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS products (
      id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(150) NOT NULL, category VARCHAR(100) NOT NULL,
      price DECIMAL(12,2) NOT NULL, size VARCHAR(50), condition_text VARCHAR(100), description TEXT,
      image VARCHAR(255), stock INT DEFAULT 1, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INT AUTO_INCREMENT PRIMARY KEY, order_code VARCHAR(30) NOT NULL UNIQUE, user_id INT NOT NULL,
      product_id INT NOT NULL, quantity INT DEFAULT 1, total DECIMAL(12,2) NOT NULL,
      payment_method VARCHAR(30) DEFAULT 'COD', payment_status ENUM('pending','demo_paid','refunded') DEFAULT 'pending',
      customer_name VARCHAR(100), phone VARCHAR(30), address TEXT, note TEXT,
      status ENUM('pending','confirmed','completed','cancelled') DEFAULT 'pending', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id), FOREIGN KEY (product_id) REFERENCES products(id)
    );
  `);
  const [paymentColumn] = await pool.query("SHOW COLUMNS FROM orders LIKE 'payment_method'");
  if (!paymentColumn.length) await pool.query("ALTER TABLE orders ADD COLUMN payment_method VARCHAR(30) DEFAULT 'COD' AFTER total, ADD COLUMN payment_status ENUM('pending','demo_paid','refunded') DEFAULT 'pending' AFTER payment_method");
  if (process.env.ADMIN_PASSWORD) {
    const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
    await pool.query("INSERT INTO users (name,email,password,role) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE password=VALUES(password), role='admin'", ['Administrator', 'admin', hash, 'admin']);
  }
  const [count] = await pool.query('SELECT COUNT(*) AS total FROM products');
  if (Number(count[0].total) === 0) {
    await pool.query(`INSERT INTO products (name,category,price,size,condition_text,description,stock) VALUES
      ('Vintage Denim Jacket','Jaket',185000,'XL','Like 90% - Bahan tebal','Jaket denim vintage dengan kondisi sangat baik. 1 of 1.',1),
      ('Boxy Flannel Shirt','Kemeja',95000,'L','Like 85% - Asli','Kemeja flannel warna earthy, cutting boxy nyaman dipakai.',1),
      ('Classic Grey Sweater','Sweater',125000,'M','Like 90% - Hangat','Sweater rajut abu-abu, lembut dan hangat untuk harian.',1),
      ('Retro Sneakers','Sepatu',220000,'42','Like 85% - Mulus','Sneakers retro dengan outsole original dan sol masih kuat.',1),
      ('Cargo Pants Olive','Celana',145000,'32','Like 90% - Original','Celana cargo fitting nyaman dengan beberapa kantong fungsional.',1),
      ('Minimal Cream Hoodie','Hoodie',165000,'L','Like 95% - Tebal','Hoodie premium cream dengan interior lembut dan tidak gerah.',1)`);
  }
  dbAvailable = true;
  console.log('MySQL connected: database uwahco ready');
}

function initializeDatabase() {
  if (!databaseInitialization) databaseInitialization = initDatabase().catch(error => {
    dbAvailable = false;
    console.error('MySQL unavailable; verify database configuration:', error.message);
    return false;
  });
  return databaseInitialization;
}
app.use(async (req, res, next) => { await initializeDatabase(); next(); });

function apiError(res, status, message) { return res.status(status).json({ error: message }); }
function requireUser(req, res, next) { if (!req.session.user) return apiError(res, 401, 'Silakan masuk terlebih dahulu.'); next(); }
function requireAdmin(req, res, next) { if (!req.session.user || req.session.user.role !== 'admin') return apiError(res, 403, 'Akses admin diperlukan.'); next(); }

app.get('/api/health', (req, res) => res.json({ status: 'ok', database: dbAvailable }));
app.get('/api/session', (req, res) => res.json({ user: req.session.user || null, whatsapp: WHATSAPP }));
app.get('/api/products', async (req, res, next) => {
  try {
    const category = String(req.query.category || 'Semua');
    const search = String(req.query.search || '').trim();
    let sql = 'SELECT * FROM products'; const conditions = []; const params = [];
    if (req.query.all !== '1') conditions.push('stock > 0');
    if (category !== 'Semua') { conditions.push('category = ?'); params.push(category); }
    if (search) { conditions.push('(name LIKE ? OR description LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
    if (conditions.length) sql += ` WHERE ${conditions.join(' AND ')}`;
    sql += ' ORDER BY created_at DESC';
    const [products] = await pool.query(sql, params);
    res.json({ products });
  } catch (error) { next(error); }
});
app.post('/api/auth/register', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim(); const email = String(req.body.email || '').trim().toLowerCase(); const password = String(req.body.password || '');
    if (!name || !email || password.length < 6) return apiError(res, 400, 'Isi nama dan email; password minimal 6 karakter.');
    const hash = await bcrypt.hash(password, 12);
    await pool.query('INSERT INTO users (name,email,password,role) VALUES (?, ?, ?, ?)', [name, email, hash, 'member']);
    res.status(201).json({ message: 'Pendaftaran berhasil.' });
  } catch (error) { if (error.code === 'ER_DUP_ENTRY') return apiError(res, 409, 'Email sudah terdaftar.'); next(error); }
});
app.post('/api/auth/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const [rows] = await pool.query('SELECT id,name,email,password,role FROM users WHERE email = ?', [email]);
    if (!rows.length || !(await bcrypt.compare(String(req.body.password || ''), rows[0].password))) return apiError(res, 401, 'Email atau password salah.');
    const user = { id: rows[0].id, name: rows[0].name, email: rows[0].email, role: rows[0].role };
    req.session.regenerate(error => {
      if (error) return next(error);
      req.session.user = user;
      req.session.save(saveError => saveError ? next(saveError) : res.json({ user }));
    });
  } catch (error) { next(error); }
});
app.post('/api/auth/logout', (req, res, next) => req.session.destroy(error => error ? next(error) : res.clearCookie('uwahco.sid').json({ message: 'Berhasil keluar.' })));

app.post('/api/orders', requireUser, async (req, res, next) => {
  const allowedMethods = ['COD', 'M-BANKING', 'QRIS'];
  const paymentMethod = allowedMethods.includes(String(req.body.payment_method || '').toUpperCase()) ? String(req.body.payment_method).toUpperCase() : 'COD';
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query('SELECT id,price,stock FROM products WHERE id = ? FOR UPDATE', [req.body.product_id]);
    if (!rows.length || rows[0].stock < 1) { await connection.rollback(); return apiError(res, 409, 'Produk sudah tidak tersedia.'); }
    const product = rows[0];
    const orderCode = 'UW-' + Date.now().toString().slice(-8);
    await connection.query(`INSERT INTO orders (order_code,user_id,product_id,quantity,total,payment_method,payment_status,customer_name,phone,address,note,status) VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, 'pending')`, [
      orderCode, req.session.user.id, product.id, product.price, paymentMethod, paymentMethod === 'COD' ? 'pending' : 'demo_paid',
      String(req.body.customer_name || req.session.user.name).slice(0, 100), String(req.body.phone || '').slice(0, 30),
      String(req.body.address || ''), String(req.body.note || '')
    ]);
    await connection.query('UPDATE products SET stock = stock - 1 WHERE id = ?', [product.id]);
    await connection.commit(); res.status(201).json({ orderCode });
  } catch (error) { await connection.rollback(); next(error); }
  finally { connection.release(); }
});
app.get('/api/orders', requireUser, async (req, res, next) => {
  try {
    const [orders] = await pool.query(`SELECT o.*, p.name AS product_name, p.image FROM orders o JOIN products p ON p.id=o.product_id WHERE o.user_id=? ORDER BY o.created_at DESC`, [req.session.user.id]);
    res.json({ orders });
  } catch (error) { next(error); }
});
app.get('/api/admin', requireAdmin, async (req, res, next) => {
  try {
    const [products] = await pool.query('SELECT * FROM products ORDER BY created_at DESC');
    const [members] = await pool.query('SELECT id,name,email,role,created_at FROM users ORDER BY created_at DESC');
    const [orders] = await pool.query(`SELECT o.*, u.name AS member_name, u.email AS member_email, p.name AS product_name FROM orders o JOIN users u ON u.id=o.user_id JOIN products p ON p.id=o.product_id ORDER BY o.created_at DESC`);
    res.json({ products, members, orders, whatsapp: WHATSAPP });
  } catch (error) { next(error); }
});
app.post('/api/admin/products', requireAdmin, upload.single('image'), async (req, res, next) => {
  try {
    const { name, category, price, size, condition_text, description, stock } = req.body;
    if (!name || !category || !Number.isFinite(Number(price)) || Number(price) < 0) return apiError(res, 400, 'Nama, kategori, dan harga valid diperlukan.');
    let image = null;
    if (req.file) {
      if (!isValidImageBuffer(req.file.buffer, req.file.mimetype)) return apiError(res, 400, 'File harus gambar JPEG, PNG, atau WebP yang valid.');
      const filename = randomUUID() + imageExtensions[req.file.mimetype];
      await saveProductImage(req.file, filename); image = '/uploads/' + filename;
    }
    const [result] = await pool.query('INSERT INTO products (name,category,price,size,condition_text,description,image,stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [name, category, Number(price), size || null, condition_text || null, description || null, image, Math.max(0, Number.parseInt(stock, 10) || 0)]);
    res.status(201).json({ id: result.insertId });
  } catch (error) { next(error); }
});
app.delete('/api/admin/products/:id', requireAdmin, async (req, res, next) => {
  try {
    const [result] = await pool.query('DELETE FROM products WHERE id=?', [req.params.id]);
    if (!result.affectedRows) return apiError(res, 404, 'Produk tidak ditemukan.');
    res.json({ message: 'Produk dihapus.' });
  } catch (error) { if (error.code === 'ER_ROW_IS_REFERENCED_2') return apiError(res, 409, 'Produk memiliki riwayat pesanan dan tidak dapat dihapus.'); next(error); }
});
app.patch('/api/admin/orders/:id/status', requireAdmin, async (req, res, next) => {
  const allowed = ['pending', 'confirmed', 'completed', 'cancelled']; const status = allowed.includes(req.body.status) ? req.body.status : null;
  if (!status) return apiError(res, 400, 'Status pesanan tidak valid.');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query('SELECT product_id,status FROM orders WHERE id=? FOR UPDATE', [req.params.id]);
    if (!rows.length) { await connection.rollback(); return apiError(res, 404, 'Pesanan tidak ditemukan.'); }
    const order = rows[0];
    if (status === 'cancelled' && order.status !== 'cancelled') {
      await connection.query('UPDATE products SET stock=stock+1 WHERE id=?', [order.product_id]);
      await connection.query("UPDATE orders SET status=?,payment_status='refunded' WHERE id=?", [status, req.params.id]);
    } else if (status !== 'cancelled' && order.status === 'cancelled') {
      const [stock] = await connection.query('SELECT stock FROM products WHERE id=? FOR UPDATE', [order.product_id]);
      if (!stock.length || stock[0].stock < 1) { await connection.rollback(); return apiError(res, 409, 'Stok tidak cukup untuk mengaktifkan kembali pesanan.'); }
      await connection.query('UPDATE products SET stock=stock-1 WHERE id=?', [order.product_id]);
      await connection.query("UPDATE orders SET status=?,payment_status='pending' WHERE id=?", [status, req.params.id]);
    } else await connection.query('UPDATE orders SET status=? WHERE id=?', [status, req.params.id]);
    await connection.commit(); res.json({ message: 'Status pesanan diperbarui.' });
  } catch (error) { await connection.rollback(); next(error); }
  finally { connection.release(); }
});
app.get('/uploads/:filename', async (req, res) => {
  const { filename } = req.params;
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(filename)) return res.sendStatus(404);
  try {
    const image = await getProductImage(filename); if (!image) return res.sendStatus(404);
    res.set({ 'Content-Type': imageContentTypes[path.extname(filename).toLowerCase()], 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
    res.send(image);
  } catch (error) { console.error('Gagal mengambil gambar:', error.message); res.status(503).json({ error: 'Penyimpanan gambar belum tersedia.' }); }
});
app.use((req, res) => apiError(res, 404, 'Endpoint tidak ditemukan.'));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  console.error('API error:', error.message);
  if (error instanceof multer.MulterError) return apiError(res, error.code === 'LIMIT_FILE_SIZE' ? 413 : 400, error.code === 'LIMIT_FILE_SIZE' ? 'Ukuran gambar maksimal 5 MB.' : 'Format upload tidak diterima.');
  apiError(res, 500, 'Terjadi kesalahan pada server.');
});

module.exports = app;
