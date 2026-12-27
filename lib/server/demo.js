import { randomUUID } from 'node:crypto';

export const DEMO_MODE = process.env.DEMO_MODE !== 'false';

const seedProducts = [
  { id: 1, name: 'Vintage Denim Jacket', category: 'Jaket', price: '185000.00', size: 'XL', condition_text: 'Like 90% - Bahan tebal', description: 'Jaket denim vintage dengan kondisi sangat baik. 1 of 1.', image: null, stock: 1, created_at: '2026-01-12T08:30:00.000Z' },
  { id: 2, name: 'Boxy Flannel Shirt', category: 'Kemeja', price: '95000.00', size: 'L', condition_text: 'Like 85% - Asli', description: 'Kemeja flannel warna earthy, cutting boxy nyaman dipakai.', image: null, stock: 1, created_at: '2026-01-11T08:30:00.000Z' },
  { id: 3, name: 'Classic Grey Sweater', category: 'Sweater', price: '125000.00', size: 'M', condition_text: 'Like 90% - Hangat', description: 'Sweater rajut abu-abu, lembut dan hangat untuk harian.', image: null, stock: 1, created_at: '2026-01-10T08:30:00.000Z' },
  { id: 4, name: 'Retro Sneakers', category: 'Sepatu', price: '220000.00', size: '42', condition_text: 'Like 85% - Mulus', description: 'Sneakers retro dengan outsole original dan sol masih kuat.', image: null, stock: 1, created_at: '2026-01-09T08:30:00.000Z' },
  { id: 5, name: 'Cargo Pants Olive', category: 'Celana', price: '145000.00', size: '32', condition_text: 'Like 90% - Original', description: 'Celana cargo fitting nyaman dengan beberapa kantong fungsional.', image: null, stock: 1, created_at: '2026-01-08T08:30:00.000Z' },
  { id: 6, name: 'Minimal Cream Hoodie', category: 'Hoodie', price: '165000.00', size: 'L', condition_text: 'Like 95% - Tebal', description: 'Hoodie premium cream dengan interior lembut dan tidak gerah.', image: null, stock: 1, created_at: '2026-01-07T08:30:00.000Z' },
];

const stateKey = '__uwahcoDemoState';
function getState() {
  if (!globalThis[stateKey]) {
    globalThis[stateKey] = {
      products: structuredClone(seedProducts),
      members: [
        { id: 1, name: 'Demo Member', email: 'member@uwahco.demo', role: 'member', created_at: new Date().toISOString() },
        { id: 2, name: 'Demo Admin', email: 'admin@uwahco.demo', role: 'admin', created_at: new Date().toISOString() },
      ],
      orders: [],
      nextProductId: 7,
      nextMemberId: 3,
      nextOrderId: 1,
    };
  }
  return globalThis[stateKey];
}

export function getDemoProducts({ category = 'Semua', search = '', all = false } = {}) {
  const normalizedSearch = search.toLowerCase();
  return getState().products
    .filter((product) => all || product.stock > 0)
    .filter((product) => category === 'Semua' || product.category === category)
    .filter((product) => !normalizedSearch || `${product.name} ${product.description || ''}`.toLowerCase().includes(normalizedSearch))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export function authenticateDemoUser(email, password) {
  const normalizedEmail = String(email).trim().toLowerCase();
  if (normalizedEmail === 'admin@uwahco.demo' && password === 'DemoAdmin2026!') {
    return { id: 2, name: 'Demo Admin', email: normalizedEmail, role: 'admin' };
  }
  if (normalizedEmail === 'member@uwahco.demo' && password === 'DemoMember2026!') {
    return { id: 1, name: 'Demo Member', email: normalizedEmail, role: 'member' };
  }
  const member = getState().members.find((item) => item.email === normalizedEmail && item.role === 'member');
  if (member && member.demoPassword === password) {
    return { id: member.id, name: member.name, email: member.email, role: member.role };
  }
  return null;
}

export function registerDemoMember({ name, email, password }) {
  const state = getState();
  const normalizedEmail = String(email).trim().toLowerCase();
  if (state.members.some((member) => member.email === normalizedEmail)) return null;
  const member = {
    id: state.nextMemberId++, name: String(name).trim(), email: normalizedEmail,
    role: 'member', demoPassword: password, created_at: new Date().toISOString(),
  };
  state.members.push(member);
  return { id: member.id, name: member.name, email: member.email, role: member.role };
}

export function getDemoAdminData() {
  const state = getState();
  const orders = state.orders.map((order) => {
    const member = state.members.find((item) => item.id === order.user_id) || { name: 'Demo Member', email: 'member@uwahco.demo' };
    const product = state.products.find((item) => item.id === order.product_id) || order.productSnapshot;
    return { ...order, member_name: member.name, member_email: member.email, product_name: product?.name || 'Produk dihapus' };
  }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  return { products: [...state.products].sort((a,b) => new Date(b.created_at) - new Date(a.created_at)), members: state.members.map(({ demoPassword, ...member }) => member), orders };
}

export function createDemoProduct(product) {
  const state = getState();
  const created = { id: state.nextProductId++, ...product, price: Number(product.price).toFixed(2), created_at: new Date().toISOString() };
  state.products.push(created);
  return created;
}

export function deleteDemoProduct(id) {
  const state = getState();
  const index = state.products.findIndex((product) => product.id === Number(id));
  if (index < 0) return 'missing';
  if (state.orders.some((order) => order.product_id === Number(id))) return 'referenced';
  state.products.splice(index, 1);
  return 'deleted';
}

export function createDemoOrder({ user, productId, customerName, phone, address, note, paymentMethod }) {
  const state = getState();
  const product = state.products.find((item) => item.id === Number(productId));
  if (!product || product.stock < 1) return null;
  product.stock -= 1;
  const order = {
    id: state.nextOrderId++, order_code: `UW-DEMO-${randomUUID().slice(0, 8).toUpperCase()}`,
    user_id: user.id, product_id: product.id, quantity: 1, total: product.price,
    payment_method: paymentMethod, payment_status: paymentMethod === 'COD' ? 'pending' : 'demo_paid',
    customer_name: customerName, phone, address, note, status: 'pending',
    created_at: new Date().toISOString(), image: product.image, product_name: product.name,
    productSnapshot: { ...product },
  };
  state.orders.push(order);
  return { ...order };
}

export function getDemoMemberOrders(userId) {
  const state = getState();
  return state.orders.filter((order) => order.user_id === userId).map((order) => ({
    ...order,
    product_name: state.products.find((product) => product.id === order.product_id)?.name || order.productSnapshot.name,
    image: state.products.find((product) => product.id === order.product_id)?.image || order.productSnapshot.image,
  })).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export function updateDemoOrderStatus(id, status) {
  const state = getState();
  const order = state.orders.find((item) => item.id === Number(id));
  if (!order) return 'missing';
  if (status === 'cancelled' && order.status !== 'cancelled') {
    const product = state.products.find((item) => item.id === order.product_id);
    if (product) product.stock += 1;
    order.payment_status = 'refunded';
  } else if (status !== 'cancelled' && order.status === 'cancelled') {
    const product = state.products.find((item) => item.id === order.product_id);
    if (!product || product.stock < 1) return 'no-stock';
    product.stock -= 1;
    order.payment_status = 'pending';
  }
  order.status = status;
  return 'updated';
}
