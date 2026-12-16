const $ = id => document.getElementById(id);
let menu = [], cart = {}, activeCategory = "All", recentOrders = [];

async function api(url, options = {}) {
  const response = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Something went wrong.");
  return data;
}
function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2600);
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function money(value) { return "₹" + Number(value).toLocaleString("en-IN"); }

async function loadMenu() {
  menu = await api("/api/menu");
  renderCategories();
  renderMenu();
}
function renderCategories() {
  const categories = ["All", ...new Set(menu.map(item => item.category))];
  $("categories").innerHTML = categories.map(c => `<button class="category-btn ${c === activeCategory ? "active" : ""}" data-category="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("");
}
function renderMenu() {
  const query = $("searchMenu").value.trim().toLowerCase();
  const filtered = menu.filter(item =>
    (activeCategory === "All" || item.category === activeCategory) &&
    (item.name.toLowerCase().includes(query) || item.description.toLowerCase().includes(query))
  );
  $("menuGrid").innerHTML = filtered.length ? filtered.map(item => `
    <article class="menu-card">
      <div class="food-art"><span class="food-tag">${escapeHtml(item.tag)}</span>${item.emoji}</div>
      <div class="menu-info"><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.description)}</p>
        <div class="menu-bottom"><span class="price">${money(item.price)}</span><button class="add-btn" data-add="${item.id}">＋ Add</button></div>
      </div>
    </article>`).join("") : '<p class="empty-state">No dishes match your search.</p>';
}
function cartItems() { return Object.entries(cart).map(([id, quantity]) => ({ item: menu.find(m => m.id === id), quantity })).filter(x => x.item); }
function renderCart() {
  const items = cartItems();
  const count = items.reduce((sum, x) => sum + x.quantity, 0);
  const subtotal = items.reduce((sum, x) => sum + x.item.price * x.quantity, 0);
  const delivery = subtotal === 0 || subtotal >= 499 ? 0 : 30;
  $("cartCount").textContent = count;
  $("subtotal").textContent = money(subtotal);
  $("delivery").textContent = money(delivery);
  $("total").textContent = money(subtotal + delivery);
  $("cartItems").innerHTML = items.length ? items.map(({item, quantity}) => `
    <div class="cart-row"><span class="cart-emoji">${item.emoji}</span><div class="cart-detail"><strong>${escapeHtml(item.name)}</strong><small>${money(item.price)} each</small></div>
    <div class="qty-controls"><button data-minus="${item.id}">−</button><span>${quantity}</span><button data-plus="${item.id}">+</button></div></div>`).join("") : '<p class="empty-state">Your cart is waiting for something tasty.</p>';
}
function openCart() { $("cartDrawer").classList.add("open"); $("drawerBackdrop").classList.add("open"); }
function closeCart() { $("cartDrawer").classList.remove("open"); $("drawerBackdrop").classList.remove("open"); }

$("categories").addEventListener("click", event => {
  const category = event.target.dataset.category;
  if (!category) return;
  activeCategory = category;
  renderCategories();
  renderMenu();
});
$("menuGrid").addEventListener("click", event => {
  const id = event.target.dataset.add;
  if (!id) return;
  cart[id] = (cart[id] || 0) + 1;
  renderCart();
  toast("Added to your cart.");
});
$("searchMenu").addEventListener("input", renderMenu);
$("openCart").addEventListener("click", openCart);
$("closeCart").addEventListener("click", closeCart);
$("drawerBackdrop").addEventListener("click", closeCart);
$("cartItems").addEventListener("click", event => {
  const plus = event.target.dataset.plus;
  const minus = event.target.dataset.minus;
  if (plus) cart[plus] = Math.min(20, (cart[plus] || 0) + 1);
  if (minus) {
    cart[minus] = (cart[minus] || 0) - 1;
    if (cart[minus] <= 0) delete cart[minus];
  }
  renderCart();
});

$("checkoutForm").addEventListener("submit", async event => {
  event.preventDefault();
  const items = cartItems().map(({item, quantity}) => ({ id: item.id, quantity }));
  if (!items.length) return toast("Add a dish before placing your order.");
  const form = new FormData(event.currentTarget);
  const body = Object.fromEntries(form.entries());
  body.items = items;
  try {
    const order = await api("/api/orders", { method: "POST", body: JSON.stringify(body) });
    cart = {};
    event.currentTarget.reset();
    renderCart();
    closeCart();
    toast(`Order ${order.id} placed successfully!`);
    await loadOrders();
    location.hash = "orders";
  } catch (error) { toast(error.message); }
});

async function loadOrders() {
  const orders = await api("/api/orders");
  recentOrders = orders;
  $("ordersList").innerHTML = orders.length ? orders.slice(0, 8).map(order => `
    <article class="order-card"><div><strong>${escapeHtml(order.id)} · ${escapeHtml(order.customer)}</strong><small>${order.items.map(i => `${i.quantity} × ${escapeHtml(i.name)}`).join(", ")} · ${new Date(order.createdAt).toLocaleString()}</small><small>Total: ${money(order.total)}</small></div><span class="status">${escapeHtml(order.status)}</span></article>`).join("") : '<p class="empty-state">Your orders will appear here after checkout.</p>';
}
$("refreshOrders").addEventListener("click", () => loadOrders().then(() => toast("Orders refreshed.")).catch(e => toast(e.message)));

$("reservationDate").min = new Date().toISOString().slice(0, 10);
$("reservationForm").addEventListener("submit", async event => {
  event.preventDefault();
  const body = Object.fromEntries(new FormData(event.currentTarget).entries());
  try {
    const reservation = await api("/api/reservations", { method: "POST", body: JSON.stringify(body) });
    event.currentTarget.reset();
    toast(`Reservation request ${reservation.id} received.`);
  } catch (error) { toast(error.message); }
});

Promise.all([loadMenu(), loadOrders()]).catch(error => toast(error.message));
renderCart();