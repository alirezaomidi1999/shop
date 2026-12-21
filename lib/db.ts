import { createClient } from "@libsql/client";
import type { Product } from "./types";

const url = process.env.TURSO_DATABASE_URL || "file:shop.db";
if (process.env.VERCEL && !process.env.TURSO_DATABASE_URL)
  throw Error("Set TURSO_DATABASE_URL");
const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

async function setup() {
  await db.batch(
    [
      `CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY,
        name TEXT,
        volume INTEGER,
        price INTEGER,
        stock INTEGER NOT NULL CHECK(stock >= 0)
      )`,
      `CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY,
        total INTEGER,
        created TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS items (
        orderId INTEGER REFERENCES orders(id),
        productId INTEGER REFERENCES products(id),
        quantity INTEGER,
        price INTEGER
      )`,
      `INSERT OR IGNORE INTO products (id, name, volume, price, stock) VALUES
    (1,'ماگ آفتاب',350,385000,12),
    (2,'ماگ موج',300,345000,8),
    (3,'ماگ شکوفه',320,410000,5),
    (4,'ماگ جنگل',400,395000,14),
    (5,'ماگ گیلاس',350,365000,6),
    (6,'ماگ شب',300,420000,3),
    (7,'ماگ کارامل',380,375000,10),
    (8,'ماگ یاس',320,355000,0),
    (9,'ماگ فیروزه',350,445000,7),
    (10,'ماگ کویر',420,395000,9),
    (11,'ماگ اسپرسو',250,295000,15),
    (12,'ماگ برف',330,360000,11)`,
    ],
    "write",
  );
  // ارتقای جدول قبلی بدون تغییر موجودی یا سفارش‌های فروشگاه
  const tx = await db.transaction("write");
  try {
    const columns = (await tx.execute("PRAGMA table_info(products)")).rows;
    if (!columns.some((column) => column.name === "image")) {
      await tx.execute("ALTER TABLE products ADD COLUMN image INTEGER");
      await tx.execute(
        "UPDATE products SET image = id WHERE id BETWEEN 1 AND 12",
      );
    }
    if (!columns.some((column) => column.name === "deleted")) {
      await tx.execute(
        "ALTER TABLE products ADD COLUMN deleted INTEGER NOT NULL DEFAULT 0",
      );
    }
    await tx.commit();
  } finally {
    tx.close();
  }
}
// هر درخواست می‌تواند اولین درخواست سرور باشد.
let ready: Promise<void> | undefined;
function ensureDatabase() {
  ready ??= setup().catch((error) => {
    ready = undefined;
    throw error;
  });
  return ready;
}

export async function products() {
  await ensureDatabase();
  const result = await db.execute(
    "SELECT id, name, volume, price, stock, image FROM products WHERE deleted = 0 ORDER BY id",
  );
  // ردیف‌های libSQL فیلدهای مخفی دارند. فقط اطلاعات محصول را به مرورگر می‌فرستیم.
  return result.rows.map((row): Product => ({
    id: Number(row.id),
    image: Number(row.image) || 1,
    name: String(row.name),
    volume: Number(row.volume),
    price: Number(row.price),
    stock: Number(row.stock),
  }));
}

export async function insertProduct(product: Omit<Product, "id">) {
  await ensureDatabase();
  const { name, volume, price, stock, image } = product;
  const result = await db.execute({
    sql: "INSERT INTO products (name, volume, price, stock, image) VALUES (?, ?, ?, ?, ?)",
    args: [name, volume, price, stock, image],
  });
  return Number(result.lastInsertRowid);
}

// نام و شناسه محصول برای گزارش سفارش‌های قبلی باقی می‌مانند.
export async function deleteProduct(id: number) {
  await ensureDatabase();
  const result = await db.execute({
    sql: "UPDATE products SET deleted = 1 WHERE id = ? AND deleted = 0",
    args: [id],
  });
  return result.rowsAffected === 1;
}

export async function updateStock(id: number, stock: number, previous: number) {
  await ensureDatabase();
  // اگر در این فاصله فروشی انجام شده باشد، عدد قدیمی را روی موجودی جدید نمی‌نویسیم.
  const result = await db.execute({
    sql: "UPDATE products SET stock = ? WHERE id = ? AND stock = ? AND deleted = 0",
    args: [stock, id, previous],
  });
  return result.rowsAffected === 1;
}

export async function recentOrders() {
  await ensureDatabase();
  const result = await db.execute(`
    SELECT orders.id, orders.total,
           group_concat(products.name || ' × ' || items.quantity, '، ') AS summary
    FROM orders
    JOIN items ON orders.id = items.orderId
    JOIN products ON products.id = items.productId
    GROUP BY orders.id
    ORDER BY orders.id DESC
    LIMIT 10
  `);
  return result.rows;
}

// همه اقلام یک سفارش با هم ثبت می‌شوند یا کل عملیات برمی‌گردد.
export async function checkout(cart: Record<string, number>) {
  const entries = Object.entries(cart);
  if (!entries.length || entries.length > 100) throw Error("Invalid cart");
  await ensureDatabase();
  const tx = await db.transaction("write");
  try {
    const order = await tx.execute("INSERT INTO orders(total) VALUES(0)");
    const orderId = Number(order.lastInsertRowid);
    let total = 0;
    for (const [key, quantity] of entries) {
      if (!Number.isSafeInteger(quantity) || quantity < 1)
        throw Error("Invalid quantity");
      const productId = Number(key);
      if (
        !Number.isSafeInteger(productId) ||
        productId < 1 ||
        String(productId) !== key
      )
        throw Error("Invalid product ID");
      // بررسی موجودی و کم کردن آن در یک دستور انجام می‌شود.
      const result = await tx.execute({
        sql: `UPDATE products
              SET stock = stock - ?
              WHERE id = ? AND stock >= ? AND deleted = 0
              RETURNING price`,
        args: [quantity, productId, quantity],
      });
      if (!result.rows.length) throw Error("Stock changed");
      const price = Number(result.rows[0].price);
      total += price * quantity;
      await tx.execute({
        sql: "INSERT INTO items (orderId, productId, quantity, price) VALUES (?, ?, ?, ?)",
        args: [orderId, productId, quantity, price],
      });
    }
    await tx.execute({
      sql: "UPDATE orders SET total = ? WHERE id = ?",
      args: [total, orderId],
    });
    await tx.commit();
    return orderId;
  } finally {
    tx.close();
  }
}
