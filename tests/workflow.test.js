import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { initDatabase, getDB, saveDB, createImportService, createOrderService, cancelOrderService, payOrderService, addProductService, deleteProductService, updateProductService } from "../src/services/storageService.js";
import { ROLE_PATHS } from "../src/services/workflow.js";

const seed = JSON.parse(fs.readFileSync(new URL("../public/data/seedData.json", import.meta.url), "utf8"));
const memory = new Map();
globalThis.localStorage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
beforeEach(() => { memory.clear(); saveDB(structuredClone(seed)); });
const create = (items = [{ product_id: "SP01", quantity: 1 }]) => createOrderService({ customer_name: "New customer", customer_phone: "0911111111", employee_id: "U02", items });

test("import -> reserve -> payment preserves customer, stock and document links", () => {
  const initial = getDB().products[0].quantity;
  const receipt = createImportService({ supplier_id: "NCC01", employee_id: "U01", product_id: "SP01", quantity: 2, import_price: 100 });
  const order = create();
  assert.equal(getDB().products[0].quantity, initial + 1);
  assert.ok(getDB().customers.some(c => c.customer_id === order.customer_id));
  assert.equal(getDB().invoices.length, seed.invoices.length);
  const { invoice } = payOrderService(order.order_id, "CASH", order.total_amount + 1000, "U03");
  assert.equal(invoice.order_id, order.order_id);
  assert.equal(invoice.change_amount, 1000);
  assert.equal(invoice.employee_id, "U03");
  assert.equal(getDB().products[0].quantity, initial + 1);
  assert.equal(getDB().events.length, 3);
  assert.ok(getDB().events.some(e => e.document_id === receipt.import_id));
  assert.equal(getDB().events.filter(e => e.order_id === order.order_id).length, 2);
});

test("insufficient payment, duplicate payment and cancel after payment do not mutate data", () => {
  const order = create(); const before = JSON.stringify(getDB());
  assert.throws(() => payOrderService(order.order_id, "CASH", 0));
  assert.equal(JSON.stringify(getDB()), before);
  payOrderService(order.order_id, "BANK_TRANSFER", undefined, "U03");
  const paid = JSON.stringify(getDB());
  assert.throws(() => payOrderService(order.order_id, "BANK_TRANSFER"));
  assert.throws(() => cancelOrderService(order.order_id));
  assert.equal(JSON.stringify(getDB()), paid);
});

test("cancel releases reserved stock exactly once", () => {
  const before = getDB().products[0].quantity;
  const order = create(); cancelOrderService(order.order_id);
  assert.equal(getDB().products[0].quantity, before);
  assert.throws(() => cancelOrderService(order.order_id));
  assert.equal(getDB().products[0].quantity, before);
  assert.equal(getDB().invoices.length, seed.invoices.length);
});

test("aggregate duplicate cart lines before checking stock; failed order is atomic", () => {
  const quantity = getDB().products[0].quantity;
  const before = JSON.stringify(getDB());
  assert.throws(() => create([{ product_id: "SP01", quantity }, { product_id: "SP01", quantity: 1 }]));
  assert.equal(JSON.stringify(getDB()), before);
});

test("reject fractional and nonfinite quantities without saving", () => {
  for (const quantity of [0, -1, 1.5, NaN, Infinity]) {
    const before = JSON.stringify(getDB());
    assert.throws(() => create([{ product_id: "SP01", quantity }]));
    assert.equal(JSON.stringify(getDB()), before);
  }
});

test("product IDs are never reused; referenced products remain available", () => {
  assert.throws(() => deleteProductService("SP01"));
  const first = addProductService({ ...seed.products[0], product_name: "New product", quantity: 0 });
  deleteProductService(first.product_id);
  const second = addProductService({ ...seed.products[0], product_name: "Next product", quantity: 0 });
  assert.notEqual(first.product_id, second.product_id);
  assert.equal(new Set(getDB().products.map(p => p.product_id)).size, getDB().products.length);
});

test("price changes preserve order prices; direct stock edits are rejected", () => {
  const order = create(); const product = getDB().products[0];
  updateProductService(product.product_id, { ...product, selling_price: 1 });
  assert.equal(getDB().orders.find(o => o.order_id === order.order_id).items[0].unit_price, order.items[0].unit_price);
  assert.throws(() => updateProductService(product.product_id, { ...product, quantity: 999 }));
});

test("existing localStorage initializes without fetching or clearing records", async () => {
  const order = create();
  const db = await initDatabase();
  assert.ok(db.orders.some(o => o.order_id === order.order_id));
  assert.equal(db.events.length, 1);
});

test("reset loads seed data only when explicitly requested", async () => {
  create(); const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => structuredClone(seed) });
  try {
    await initDatabase(true);
    assert.equal(getDB().orders.length, seed.orders.length);
    assert.equal(getDB().events.length, 0);
  } finally { globalThis.fetch = originalFetch; }
});

test("role paths support the sales to cashier handoff", () => {
  assert.ok(ROLE_PATHS.Staff.includes("/orders"));
  assert.ok(!ROLE_PATHS.Staff.includes("/payments"));
  assert.ok(ROLE_PATHS.Cashier.includes("/payments"));
  assert.ok(!ROLE_PATHS.Cashier.includes("/orders"));
  assert.ok(Object.values(ROLE_PATHS).every(paths => paths.includes("/flow")));
});
