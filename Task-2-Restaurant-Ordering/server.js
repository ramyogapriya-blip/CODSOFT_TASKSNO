const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
const RESERVATIONS_FILE = path.join(DATA_DIR, "reservations.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const menu = [
  { id: "m1", name: "Classic Margherita", category: "Pizza", description: "Tomato, mozzarella, fresh basil", price: 249, emoji: "🍕", tag: "Bestseller" },
  { id: "m2", name: "Farmhouse Pizza", category: "Pizza", description: "Capsicum, onion, mushroom, olives", price: 329, emoji: "🍕", tag: "Popular" },
  { id: "m3", name: "Crispy Paneer Burger", category: "Burgers", description: "Spiced paneer, lettuce, house sauce", price: 189, emoji: "🍔", tag: "Veg" },
  { id: "m4", name: "Classic Chicken Burger", category: "Burgers", description: "Grilled chicken, cheese, fresh lettuce", price: 229, emoji: "🍔", tag: "Popular" },
  { id: "m5", name: "Alfredo Pasta", category: "Pasta", description: "Creamy white sauce, herbs, parmesan", price: 269, emoji: "🍝", tag: "Chef's pick" },
  { id: "m6", name: "Arrabbiata Pasta", category: "Pasta", description: "Tomato chilli sauce, garlic, basil", price: 249, emoji: "🍝", tag: "Spicy" },
  { id: "m7", name: "Chocolate Brownie", category: "Desserts", description: "Warm chocolate brownie", price: 129, emoji: "🍫", tag: "Sweet" },
  { id: "m8", name: "Mango Cheesecake", category: "Desserts", description: "Creamy cheesecake with mango", price: 159, emoji: "🍰", tag: "New" },
  { id: "m9", name: "Fresh Lime Soda", category: "Drinks", description: "Fresh lime, soda, a hint of mint", price: 79, emoji: "🍹", tag: "Refreshing" },
  { id: "m10", name: "Cold Coffee", category: "Drinks", description: "Chilled coffee with creamy foam", price: 119, emoji: "🥤", tag: "Popular" }
];

function readJson(file) {
  try { return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : []; }
  catch (error) { console.error("Data read error:", error.message); return []; }
}
function writeJson(file, data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}
function clean(v) { return String(v ?? "").trim(); }

app.get("/api/menu", (req, res) => {
  const category = clean(req.query.category);
  res.json(category && category !== "All" ? menu.filter(item => item.category === category) : menu);
});

app.get("/api/orders", (req, res) => res.json(readJson(ORDERS_FILE)));

app.post("/api/orders", (req, res) => {
  const customer = clean(req.body.customer);
  const phone = clean(req.body.phone);
  const address = clean(req.body.address);
  const items = Array.isArray(req.body.items) ? req.body.items : [];

  if (!customer || !phone || !address || !items.length) {
    return res.status(400).json({ message: "Enter your name, phone, delivery address and at least one menu item." });
  }
  if (!/^[0-9+\-\s]{8,15}$/.test(phone)) {
    return res.status(400).json({ message: "Enter a valid phone number." });
  }

  const normalized = [];
  for (const item of items) {
    const menuItem = menu.find(m => m.id === clean(item.id));
    const quantity = Number(item.quantity);
    if (!menuItem || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      return res.status(400).json({ message: "One or more cart items are invalid." });
    }
    normalized.push({ id: menuItem.id, name: menuItem.name, price: menuItem.price, quantity });
  }
  const subtotal = normalized.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const order = {
    id: "ORD-" + Date.now().toString().slice(-7),
    customer, phone, address, items: normalized,
    subtotal, deliveryFee: subtotal >= 499 ? 0 : 30,
    total: subtotal + (subtotal >= 499 ? 0 : 30),
    status: "Received",
    createdAt: new Date().toISOString()
  };
  const orders = readJson(ORDERS_FILE);
  orders.unshift(order);
  writeJson(ORDERS_FILE, orders);
  res.status(201).json(order);
});

app.patch("/api/orders/:id/status", (req, res) => {
  const allowed = ["Received", "Preparing", "Ready", "Out for delivery", "Delivered", "Cancelled"];
  const status = clean(req.body.status);
  if (!allowed.includes(status)) return res.status(400).json({ message: "Invalid order status." });
  const orders = readJson(ORDERS_FILE);
  const order = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ message: "Order not found." });
  order.status = status;
  writeJson(ORDERS_FILE, orders);
  res.json(order);
});

app.post("/api/reservations", (req, res) => {
  const name = clean(req.body.name);
  const phone = clean(req.body.phone);
  const date = clean(req.body.date);
  const time = clean(req.body.time);
  const guests = Number(req.body.guests);
  if (!name || !phone || !date || !time || !Number.isInteger(guests) || guests < 1 || guests > 12) {
    return res.status(400).json({ message: "Please complete all reservation fields. Guest count must be 1–12." });
  }
  const reservation = {
    id: "RES-" + Date.now().toString().slice(-7),
    name, phone, date, time, guests,
    status: "Requested",
    createdAt: new Date().toISOString()
  };
  const reservations = readJson(RESERVATIONS_FILE);
  reservations.unshift(reservation);
  writeJson(RESERVATIONS_FILE, reservations);
  res.status(201).json(reservation);
});

app.get("/api/reservations", (req, res) => res.json(readJson(RESERVATIONS_FILE)));
app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, () => console.log(`DineDesk running at http://localhost:${PORT}`));