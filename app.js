require('dotenv').config();
const express = require('express');
const session = require('express-session');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const WHATSAPP = process.env.WHATSAPP_NUMBER || '6282249085969';
const uploadDirectory = path.join(__dirname, 'public/uploads');
const imageExtensions = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};
const imageContentTypes = {
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp'
};
const useEdgeOneBlob = process.env.EDGEONE_BLOB_ENABLED === 'true' || process.env.NODE_ENV === 'production';
let blobStorePromise;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'uwahco-local-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 }
}));

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (!Object.hasOwn(imageExtensions, file.mimetype)) {
      return cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname));
    }
    cb(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024 }
});

function getBlobStore() {
  if (!blobStorePromise) {
    blobStorePromise = import('@edgeone/pages-blob').then(({ getStore }) =>
      getStore(process.env.EDGEONE_BLOB_STORE || 'uwahco-product-images')
    );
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
  await fs.writeFile(path.join(uploadDirectory, filename), file.buffer, { flag: 'wx' });
}

async function getProductImage(filename) {
  if (useEdgeOneBlob) {
    const store = await getBlobStore();
    const image = await store.get(`products/${filename}`, { type: 'arrayBuffer' });
    return image ? Buffer.from(image) : null;
  }
  try {
    return await fs.readFile(path.join(uploadDirectory, filename));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

let pool;
let dbAvailable = false;
let databaseInitialization;

async function initDatabase() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: process.env.DB_PORT || 3306,
    multipleStatements: true
  });
  await connection.query('CREATE DATABASE IF NOT EXISTS uwahco CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
  await connection.end();
  pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: process.env.DB_PORT || 3306,
    database: 'uwahco',
    waitForConnections: true,
    connectionLimit: 10,
    multipleStatements: true
  });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role ENUM('member','admin') DEFAULT 'member',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS products (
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
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INT AUTO_INCREMENT PRIMARY KEY,
      order_code VARCHAR(30) NOT NULL UNIQUE,
      user_id INT NOT NULL,
      product_id INT NOT NULL,
      quantity INT DEFAULT 1,
      total DECIMAL(12,2) NOT NULL,
      customer_name VARCHAR(100),
      phone VARCHAR(30),
      address TEXT,
      note TEXT,
      status ENUM('pending','confirmed','completed','cancelled') DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );
  `);
  const adminHash = await bcrypt.hash('AdminDemo2026!', 10);
  await pool.query('INSERT IGNORE INTO users (name,email,password,role) VALUES (?, ?, ?, ?)', ['Administrator', 'admin', adminHash, 'admin']);

  const [count] = await pool.query('SELECT COUNT(*) AS total FROM products');
  if (count[0].total === 0) {
    await pool.query(`INSERT INTO products (name,category,price,size,condition_text,description,image,stock) VALUES
      ('Vintage Denim Jacket','Jaket',185000,'XL','Like 90% - Bahan tebal','Jaket denim vintage dengan kondisi sangat baik. 1 of 1.',NULL,1),
      ('Boxy Flannel Shirt','Kemeja',95000,'L','Like 85% - Asli','Kemeja flannel warna earthy, cutting boxy nyaman dipakai.',NULL,1),
      ('Classic Grey Sweater','Sweater',125000,'M','Like 90% - Hangat','Sweater rajut abu-abu, lembut dan hangat untuk harian.',NULL,1),
      ('Retro Adidas Sneakers','Sepatu',220000,'42','Like 85% - Mulus','Sneakers retro dengan outsole original dan sol masih kuat.',NULL,1),
      ('Cargo Pants Olive','Celana',145000,'32','Like 90% - Original','Celana cargo fitting nyaman dengan beberapa kantong fungsional.',NULL,1),
      ('Minimal Cream Hoodie','Hoodie',165000,'L','Like 95% - Tebal','Hoodie premium cream dengan interior lembut dan tidak gerah.',NULL,1)
    `);
  }
  const [paymentColumn] = await pool.query("SHOW COLUMNS FROM orders LIKE 'payment_method'");
  if (!paymentColumn.length) {
    await pool.query("ALTER TABLE orders ADD COLUMN payment_method VARCHAR(30) DEFAULT 'COD' AFTER total, ADD COLUMN payment_status ENUM('pending','demo_paid','refunded') DEFAULT 'pending' AFTER payment_method");
  }
  dbAvailable = true;
  console.log('MySQL connected: database uwahco ready');
}

function initializeDatabase() {
  if (!databaseInitialization) {
    databaseInitialization = initDatabase().catch(error => {
      dbAvailable = false;
      console.error('Database tidak tersedia. Periksa konfigurasi MySQL dan restart server.');
      console.error(error.message);
      return false;
    });
  }
  return databaseInitialization;
}

app.use(async (req, res, next) => {
  await initializeDatabase();
  next();
});

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.whatsapp = WHATSAPP;
  next();
});

app.get('/uploads/:filename', async (req, res) => {
  const { filename } = req.params;
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(filename)) return res.sendStatus(404);

  try {
    const image = await getProductImage(filename);
    if (!image) return res.sendStatus(404);
    res.set({
      'Content-Type': imageContentTypes[path.extname(filename).toLowerCase()],
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff'
    });
    res.send(image);
  } catch (error) {
    console.error('Gagal mengambil gambar produk:', error.message);
    res.status(503).send('Penyimpanan gambar belum tersedia.');
  }
});

async function getProducts(where = '', params = []) {
  if (!dbAvailable) return [];
  const [rows] = await pool.query(`SELECT * FROM products ${where} ORDER BY created_at DESC`, params);
  return rows;
}

app.get('/', async (req, res) => {
  const products = await getProducts('WHERE stock > 0', []);
  res.render('home', { products });
});

app.get('/katalog', async (req, res) => {
  const category = req.query.category || 'Semua';
  const search = (req.query.search || '').trim();
  let where = 'WHERE stock > 0';
  const params = [];
  if (category !== 'Semua') { where += ' AND category = ?'; params.push(category); }
  if (search) { where += ' AND (name LIKE ? OR description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  const products = await getProducts(where, params);
  res.render('catalog', { products, category, search });
});

app.get('/masuk', (req, res) => res.render('auth', { mode: 'login', error: null }));
app.post('/masuk', async (req, res) => {
  if (!dbAvailable) return res.render('auth', { mode: 'login', error: 'Database belum tersedia.' });
  const email = (req.body.email || '').trim().toLowerCase();
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  if (!rows.length || !(await bcrypt.compare(req.body.password || '', rows[0].password))) {
    return res.render('auth', { mode: 'login', error: 'Email atau password salah.' });
  }
  req.session.user = { id: rows[0].id, name: rows[0].name, email: rows[0].email, role: rows[0].role };
  res.redirect(rows[0].role === 'admin' ? '/admin' : '/katalog');
});

app.get('/daftar', (req, res) => res.render('auth', { mode: 'register', error: null }));
app.post('/daftar', async (req, res) => {
  if (!dbAvailable) return res.render('auth', { mode: 'register', error: 'Database belum tersedia.' });
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();
  if (!name || !email || !req.body.password) return res.render('auth', { mode: 'register', error: 'Lengkapi semua data.' });
  if (req.body.password.length < 6) return res.render('auth', { mode: 'register', error: 'Password minimal 6 karakter.' });
  try {
    const hash = await bcrypt.hash(req.body.password, 10);
    await pool.query('INSERT INTO users (name,email,password,role) VALUES (?, ?, ?, ?)', [name, email, hash, 'member']);
    res.redirect('/masuk?registered=1');
  } catch (error) {
    res.render('auth', { mode: 'register', error: 'Email sudah terdaftar.' });
  }
});

app.post('/keluar', (req, res) => req.session.destroy(() => res.redirect('/')));

function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin') return res.redirect('/masuk');
  next();
}

app.get('/admin', requireAdmin, async (req, res) => {
  const products = await getProducts();
  let members = [];
  let orders = [];
  if (dbAvailable) {
    const [rows] = await pool.query("SELECT id,name,email,role,created_at FROM users ORDER BY created_at DESC");
    members = rows;
    const [orderRows] = await pool.query(`SELECT o.*, u.name AS member_name, u.email AS member_email, p.name AS product_name
      FROM orders o JOIN users u ON u.id=o.user_id JOIN products p ON p.id=o.product_id
      ORDER BY o.created_at DESC`);
    orders = orderRows;
  }
  res.render('admin', { products, members, orders,
      completedOrders: orders.filter(o => o.status === 'completed').length,
      processingOrders: orders.filter(o => o.status === 'confirmed').length,
      pendingOrders: orders.filter(o => o.status === 'pending').length,
      cancelledOrders: orders.filter(o => o.status === 'cancelled').length,
      recentOrders: orders.slice(0, 5).map(o => ({ id:o.order_code, customerName:o.customer_name || o.member_name, total:o.total, status:o.status })),
      recentTransactions: orders.slice(0, 10).map(o => ({ id:o.order_code, date:o.created_at, total:o.total, paymentMethod:o.payment_method || 'COD', status:o.status }))
    });
});

app.post('/admin/products', requireAdmin, upload.single('image'), async (req, res) => {
  if (!dbAvailable) return res.redirect('/admin');
  let image = null;
  if (req.file) {
    if (!isValidImageBuffer(req.file.buffer, req.file.mimetype)) {
      return res.status(400).send('File harus berupa gambar JPEG, PNG, atau WebP yang valid.');
    }
    const filename = randomUUID() + imageExtensions[req.file.mimetype];
    await saveProductImage(req.file, filename);
    image = '/uploads/' + filename;
  }
  await pool.query(`INSERT INTO products (name,category,price,size,condition_text,description,image,stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [
    req.body.name, req.body.category, req.body.price, req.body.size, req.body.condition_text, req.body.description, image, req.body.stock || 1
  ]);
  res.redirect('/admin');
});

app.post('/admin/products/:id/delete', requireAdmin, async (req, res) => {
  if (dbAvailable) await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
  res.redirect('/admin');
});

app.post('/admin/orders/:id/status', requireAdmin, async (req, res) => {
  if (dbAvailable) {
    const allowed = ['pending', 'confirmed', 'completed', 'cancelled'];
    const status = allowed.includes(req.body.status) ? req.body.status : 'pending';
    const [rows] = await pool.query('SELECT product_id,status,payment_method FROM orders WHERE id=?', [req.params.id]);
    if (rows.length) {
      const order = rows[0];
      if (status === 'cancelled' && order.status !== 'cancelled') {
        await pool.query('UPDATE products SET stock=stock+1 WHERE id=?', [order.product_id]);
        await pool.query("UPDATE orders SET status=?,payment_status='refunded' WHERE id=?", [status, req.params.id]);
      } else if (status !== 'cancelled' && order.status === 'cancelled') {
        const [stockRows] = await pool.query('SELECT stock FROM products WHERE id=?', [order.product_id]);
        if (stockRows.length && stockRows[0].stock > 0) await pool.query('UPDATE products SET stock=stock-1 WHERE id=?', [order.product_id]);
        await pool.query('UPDATE orders SET status=?,payment_status=? WHERE id=?', [status, 'pending', req.params.id]);
      } else {
        await pool.query('UPDATE orders SET status=? WHERE id=?', [status, req.params.id]);
      }
    }
  }
  const notice = status === 'confirmed' ? 'accepted' : status === 'completed' ? 'completed' : status === 'cancelled' ? 'cancelled' : 'updated';
  res.redirect('/admin?notice=' + notice);
});

app.post('/pesan', async (req, res) => {
  if (!req.session.user) return res.redirect('/masuk');
  if (!dbAvailable) return res.redirect('/katalog');
  const allowedMethods = ['COD', 'M-BANKING', 'QRIS'];
  const paymentMethod = allowedMethods.includes((req.body.payment_method || '').toUpperCase()) ? req.body.payment_method.toUpperCase() : 'COD';
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query('SELECT id,name,price,stock FROM products WHERE id = ? FOR UPDATE', [req.body.product_id]);
    if (!rows.length || rows[0].stock < 1) {
      await connection.rollback();
      return res.redirect('/katalog?notice=not_available');
    }
    const product = rows[0];
    const orderCode = 'UW-' + Date.now().toString().slice(-8);
    const paymentStatus = paymentMethod === 'COD' ? 'pending' : 'demo_paid';
    await connection.query(`INSERT INTO orders (order_code,user_id,product_id,quantity,total,payment_method,payment_status,customer_name,phone,address,note,status) VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, 'pending')`, [
      orderCode, req.session.user.id, product.id, product.price, paymentMethod, paymentStatus,
      req.body.customer_name || req.session.user.name, req.body.phone,
      req.body.address, req.body.note || ''
    ]);
    await connection.query('UPDATE products SET stock = stock - 1 WHERE id = ?', [product.id]);
    await connection.commit();
    res.redirect('/pesanan?success=' + encodeURIComponent(orderCode));
  } catch (error) {
    await connection.rollback();
    console.error(error);
    res.redirect('/katalog?notice=order_failed');
  } finally {
    connection.release();
  }
});

app.get('/pesanan', async (req, res) => {
  if (!req.session.user) return res.redirect('/masuk');
  if (!dbAvailable) return res.status(503).send('Database belum tersedia.');
  const [orders] = await pool.query(`SELECT o.*, p.name AS product_name, p.image
    FROM orders o JOIN products p ON p.id=o.product_id
    WHERE o.user_id=? ORDER BY o.created_at DESC`, [req.session.user.id]);
  res.render('orders', { orders, successCode:req.query.success || null });
});

app.get('/tentang', (req, res) => {
  res.render('about');
});

app.use((req, res) => res.status(404).render('404'));

if (require.main === module) {
  app.listen(PORT, () => console.log(`Uwah&Co running at http://localhost:${PORT}`));
}

module.exports = app;
