// Creates TEST accounts and demo restaurants for local development.
// Usage: npm run seed   (safe to run again: existing records are kept)
//
// Every account uses the reserved ".test" domain and the shared password below,
// so test records are easy to recognise. Never run this against production.
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const { query, pool } = require('./config/db');
const { saveImage } = require('./utils/images');
const { readOptions } = require('./services/options');

// Shows how options work: a size to choose, and extras
const PIZZA = readOptions([
  { name: 'Size', required: true, max: 1, choices: [{ name: 'Medium' }, { name: 'Large', price: 120 }] },
  { name: 'Extras', max: 2, choices: [{ name: 'More cheese', price: 40 }, { name: 'Olives', price: 25 }, { name: 'Chilli' }] },
]).options;

const PASSWORD = 'Test1234';
const DEFAULT_TENANT = '00000000-0000-0000-0000-000000000001';
const IMAGES = path.join(__dirname, '..', 'customer', 'assets', 'images');

const image = (file) => saveImage(fs.readFileSync(path.join(IMAGES, file)).toString('base64'));

const USERS = [
  // is_platform_admin lets this admin see and manage users of every tenant
  { key: 'admin', name: 'Test Admin', email: 'admin@godelivery.test', role: 'admin', phone: '0911000001', platformAdmin: true },
  { key: 'manager1', name: 'Test ManagerOne', email: 'manager1@godelivery.test', role: 'restaurant_manager', phone: '0911000002' },
  { key: 'manager2', name: 'Test ManagerTwo', email: 'manager2@godelivery.test', role: 'restaurant_manager', phone: '0911000003' },
  { key: 'customer', name: 'Test Customer', email: 'customer@godelivery.test', role: 'customer', phone: '0911000004' },
  { key: 'rider', name: 'Test Rider', email: 'rider@godelivery.test', role: 'rider', phone: '0911000005' },
];

const CATEGORIES = [
  ['Pizza', 'Category/pizza.jpg'],
  ['Burgers', 'Category/burger1.jpg'],
  ['Habesha', 'Category/habesha.jpg'],
];

const RESTAURANTS = [
  {
    manager: 'manager1', name: 'Test Pizza House', category: 'Pizza', location: 'Bole, Addis Ababa',
    phone: '0111000001', image: 'Category/pizza.jpg', logo: 'Category/pizza.jpg', minutes: 30, position: [8.9956, 38.7875],
    menu: [
      ['Margherita Pizza', 350, 'Tomato, mozzarella and basil', 'Menu/P1.jpg'],
      ['Special Pizza', 480, 'Loaded with vegetables and cheese', 'Menu/P2.jpg'],
    ],
  },
  {
    manager: 'manager2', name: 'Test Burger Spot', category: 'Burgers', location: 'Piassa, Addis Ababa',
    phone: '0111000002', image: 'Category/burger1.jpg', logo: 'Category/burger1.jpg', minutes: 25, position: [9.0349, 38.7525],
    menu: [
      ['Classic Burger', 280, 'Beef patty, lettuce and tomato', 'Menu/B1.jpg'],
      ['Double Cheese Burger', 390, 'Two patties with melted cheese', 'Menu/B2.jpg'],
    ],
  },
];

async function seedUser(user, hash) {
  await query(
    `INSERT INTO Users (name, email, password, role, phone_number, address, is_platform_admin, email_verified)
     VALUES ($1, $2, $3, $4, $5, 'Addis Ababa', $6, true) ON CONFLICT (email) DO NOTHING`,
    [user.name, user.email, hash, user.role, user.phone, Boolean(user.platformAdmin)]
  );
  const { rows } = await query('SELECT user_id FROM Users WHERE email = $1', [user.email]);
  const userId = rows[0].user_id;

  if (user.role === 'admin' || user.role === 'restaurant_manager') {
    await query(
      `INSERT INTO UserTenants (user_id, tenant_id, tenant_role, status)
       VALUES ($1, $2, 'tenant_admin', 'active') ON CONFLICT (user_id, tenant_id) DO NOTHING`,
      [userId, DEFAULT_TENANT]
    );
  }
  if (user.role === 'rider') {
    await query(
      `INSERT INTO Riders (rider_id, vehicle_type, status, location)
       VALUES ($1, 'motorcycle', 'available', 'Addis Ababa') ON CONFLICT (rider_id) DO NOTHING`,
      [userId]
    );
  }
  return userId;
}

async function seedCategory([name, file]) {
  // The schema inserts categories whose image is a file name, not image data
  const updated = await query(
    `UPDATE Categories SET image = $2 WHERE name = $1 AND (image IS NULL OR image NOT LIKE '/uploads/%')`,
    [name, await image(file)]
  );
  if (updated.rowCount === 0) {
    await query(
      `INSERT INTO Categories (name, image)
       SELECT $1::varchar, $2 WHERE NOT EXISTS (SELECT 1 FROM Categories WHERE name = $1::varchar)`,
      [name, await image(file)]
    );
  }
}

async function seedRestaurant(r, managerId) {
  const existing = await query('SELECT restaurant_id FROM Restaurants WHERE manager_id = $1', [managerId]);
  if (existing.rows.length > 0) {
    await query('UPDATE Restaurants SET latitude = $2, longitude = $3 WHERE manager_id = $1 AND latitude IS NULL', [managerId, ...r.position]);
    return;
  }

  const { rows } = await query(
    `INSERT INTO Restaurants (name, location, phone_number, image, logo, opening_hours, average_delivery_time, manager_id, category, latitude, longitude)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING restaurant_id`,
    [r.name, r.location, r.phone, await image(r.image), await image(r.logo), JSON.stringify('Mon-Sun 09:00-22:00'), r.minutes, managerId, r.category, ...r.position]
  );
  for (const [name, price, description, file] of r.menu) {
    await query(
      `INSERT INTO MenuItems (name, price, restaurant_id, description, image, category, availability_status, options)
       VALUES ($1, $2, $3, $4, $5, $6, true, $7)`,
      [name, price, rows[0].restaurant_id, description, await image(file), r.category, JSON.stringify(r.category === 'Pizza' ? PIZZA : [])]
    );
  }
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to create test accounts while NODE_ENV=production');
  }
  const hash = await bcrypt.hash(PASSWORD, 10);
  const ids = {};
  for (const user of USERS) ids[user.key] = await seedUser(user, hash);
  for (const category of CATEGORIES) await seedCategory(category);
  for (const restaurant of RESTAURANTS) await seedRestaurant(restaurant, ids[restaurant.manager]);

  console.log(`\nTEST accounts (password for all: ${PASSWORD})`);
  console.table(USERS.map(({ role, email }) => ({ role, email })));
}

main()
  .catch((error) => {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
