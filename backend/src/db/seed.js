import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDatabase, runInTransaction, setCounterAtLeast } from './database.js';
import {
  Role,
  User,
  Category,
  Brand,
  Product,
  RacketSpec,
  ProductVariant,
  StringingOption,
  Voucher,
  Cart,
  CartItem,
  Order,
  OrderItem,
  OrderStatusLog,
  InventoryLog,
  Review,
} from './models.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');
const DB_PATH = path.join(ROOT_DIR, 'database', 'sportnexus.sqlite');

const collections = [
  ['roles', Role],
  ['users', User],
  ['categories', Category],
  ['brands', Brand],
  ['products', Product],
  ['racket_specs', RacketSpec],
  ['product_variants', ProductVariant],
  ['stringing_options', StringingOption],
  ['vouchers', Voucher],
  ['carts', Cart],
  ['cart_items', CartItem],
  ['orders', Order],
  ['order_items', OrderItem],
  ['order_status_logs', OrderStatusLog],
  ['inventory_logs', InventoryLog],
  ['reviews', Review],
];

export async function migrateSQLite() {
  if (!fs.existsSync(DB_PATH)) {
    throw new Error(`Không tìm thấy SQLite nguồn để nhập dữ liệu: ${DB_PATH}`);
  }

  await connectDatabase();
  const sqlite = new DatabaseSync(DB_PATH, { readOnly: true });

  try {
    const existingCounts = await Promise.all(collections.map(([, Model]) => Model.countDocuments()));
    if (existingCounts.some((count) => count > 0)) {
      throw new Error('MongoDB không trống. Dừng nhập để tránh ghi đè hoặc nhân đôi dữ liệu.');
    }

    const records = collections.map(([table, Model]) => ({
      table,
      Model,
      rows: sqlite.prepare(`SELECT * FROM ${table} ORDER BY ${table === 'racket_specs' ? 'product_id' : 'id'} ASC`).all(),
    }));

    await runInTransaction(async (session) => {
      for (const { table, Model, rows } of records) {
        if (rows.length === 0) continue;
        await Model.insertMany(rows, { session, ordered: true });
        const maxId = Math.max(...rows.map((row) => Number(row.id || row.product_id || 0)));
        if (table !== 'racket_specs') {
          await setCounterAtLeast(table, maxId, session);
        }
      }
    });

    const counts = Object.fromEntries(
      await Promise.all(collections.map(async ([table, Model]) => [table, await Model.countDocuments()]))
    );
    console.log('Đã nhập dữ liệu SQLite sang MongoDB:', counts);
  } finally {
    sqlite.close();
    await mongoose.disconnect();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  migrateSQLite().catch((err) => {
    console.error('[SportNexus SQLite migration error]', err);
    process.exitCode = 1;
  });
}
