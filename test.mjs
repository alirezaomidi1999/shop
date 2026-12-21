import assert from "node:assert/strict";
process.env.TURSO_DATABASE_URL = "file::memory:";
const {
  products,
  updateStock,
  checkout,
  recentOrders,
  insertProduct,
  deleteProduct,
} = await import("./lib/db.ts");
const { filterProducts, pageSize } = await import("./lib/catalog.ts");
assert.deepEqual(await recentOrders(), []);
await assert.rejects(checkout({ "01": 1 }), /Invalid product ID/);
await assert.rejects(checkout({ 1: -1 }), /Invalid quantity/);
for (const product of await products()) {
  assert.equal(Object.getPrototypeOf(product), Object.prototype);
  assert.deepEqual(Reflect.ownKeys(product).sort(), [
    "id",
    "image",
    "name",
    "price",
    "stock",
    "volume",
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
const list = await products();
const filters = {
  query: "",
  available: false,
  minimum: "",
  maximum: "",
  sort: "default",
};
assert.equal(list.length, 12);
assert.equal(list.slice(0, pageSize).length, 10);
assert.equal(
  filterProducts(list, { ...filters, sort: "cheap" })[0].price,
  295000,
);
assert.equal(
  filterProducts(list, { ...filters, sort: "expensive" })[0].price,
  445000,
);
assert.deepEqual(
  filterProducts(list, {
    ...filters,
    available: true,
    minimum: "345000",
    maximum: "355000",
  }).map((p) => p.id),
  [2],
);
const id = await insertProduct({
  name: "Sample",
  volume: 330,
  price: 200000,
  stock: 5,
  image: 3,
});
assert.equal(
  filterProducts(await products(), { ...filters, sort: "new" })[0].image,
  3,
);
await checkout({ [id]: 1 });
assert.equal(await deleteProduct(id), true);
assert.equal(
  (await products()).some((p) => p.id === id),
  false,
);
assert.equal(await updateStock(id, 6, 4), false);
await assert.rejects(checkout({ [id]: 1 }), /Stock changed/);
assert.match((await recentOrders())[0].summary, /Sample/);
console.log(
  "Inventory, checkout, filters, product creation and deletion passed",
);
