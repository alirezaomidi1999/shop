import { createClient } from "@libsql/client";

// این دیتابیس فقط تا پایان اجرای تمرین در حافظه می‌ماند.
const db = createClient({ url: "file::memory:" });
await db.execute(
  "CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, stock INTEGER)",
);
await db.execute(
  "INSERT INTO products (id, name, stock) VALUES (1, 'ماگ آفتاب', 12)",
);

async function showStock() {
  const result = await db.execute("SELECT id, name, stock FROM products");
  console.table(result.rows);
}

await showStock();
const change = await db.execute({
  sql: "UPDATE products SET stock = ? WHERE id = ? AND stock = ?",
  args: [8, 1, 12],
});
console.log("تعداد ردیف‌های تغییرکرده", change.rowsAffected);
await showStock();
db.close();
