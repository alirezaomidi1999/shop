import assert from "node:assert/strict";
process.env.TURSO_DATABASE_URL = "file::memory:";
const { products, updateStock, checkout, recentOrders } =
  await import("./lib/db.ts");
assert.deepEqual(await recentOrders(), []);
await assert.rejects(checkout({ "01": 1 }), /Invalid product ID/);
await assert.rejects(checkout({ 1: -1 }), /Invalid quantity/);
for (const product of await products()) {
  assert.equal(Object.getPrototypeOf(product), Object.prototype);
  assert.deepEqual(Reflect.ownKeys(product).sort(), [
    "id", "name", "price", "stock", "volume",
  ]);
}
const stock = async () => (await products())[0].stock;
assert.equal(await stock(), 12);
assert.equal(await updateStock(1, 2, 12), true);
assert.equal(await updateStock(1, 8, 12), false);
assert.equal(await stock(), 2);
await assert.rejects(checkout({ 1: 1, 8: 1 }));
assert.equal(await stock(), 2);
assert.equal((await recentOrders()).length, 0);
await checkout({ 1: 2 });
assert.equal(await stock(), 0);
assert.equal((await recentOrders())[0].total, 770000);
await assert.rejects(checkout({ 1: 1 }));
console.log("Inventory, rollback and order tests passed");
