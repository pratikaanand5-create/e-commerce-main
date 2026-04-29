const API = "http://localhost:5000/api";

// --- State & Auth ---
function getToken() {
  return localStorage.getItem("token");
}

function updateNav() {
  const authLink = document.getElementById("auth-link");
  const cartCount = document.getElementById("cart-count");
  if (authLink) {
    if (getToken()) {
      authLink.innerText = "Logout";
      authLink.href = "#";
      authLink.onclick = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.reload();
      };
    } else {
      authLink.innerText = "Login";
      authLink.href = "login.html";
    }
  }

  if (cartCount) {
    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    cartCount.innerText = cart.length;
  }
}

// --- Products & Grid ---
async function loadProducts() {
  try {
    const res = await fetch(`${API}/products`);
    const data = await res.json();

    document.getElementById("products").innerHTML = data.map(p => `
      <div class="card">
        <img src="${p.image || 'https://via.placeholder.com/300'}" class="card-img" alt="${p.name}">
        <div class="card-content">
          <h3 class="card-title">${p.name}</h3>
          <p class="card-price">$${p.price.toFixed(2)}</p>
          <button onclick="viewProduct('${p._id}')" class="btn">View Details</button>
        </div>
      </div>
    `).join("");
  } catch (e) {
    document.getElementById("products").innerHTML = "<p>Error loading products.</p>";
  }
}

function viewProduct(id) {
  localStorage.setItem("productId", id);
  window.location = "product.html";
}

async function loadProductDetails() {
  const productId = localStorage.getItem("productId");
  if (!productId) {
    document.getElementById("name").innerText = "No product selected";
    return;
  }

  try {
    const res = await fetch(`${API}/products/${productId}`);
    if (!res.ok) throw new Error("Product fetch failed");

    // Store globally for add to cart
    window.currentProduct = await res.json();
    const product = window.currentProduct;

    document.getElementById("name").innerText = product.name || "Unknown Product";
    document.getElementById("desc").innerText = product.description || "";
    document.getElementById("price").innerText = `$${product.price.toFixed(2) || 0}`;
    if (product.image) document.getElementById("product-img").src = product.image;
  } catch (err) {
    document.getElementById("name").innerText = "Error loading product";
  }
}

// --- Cart ---
function addToCart() {
  if (!window.currentProduct) return;
  const cart = JSON.parse(localStorage.getItem("cart")) || [];

  cart.push({
    id: window.currentProduct._id,
    name: window.currentProduct.name,
    price: window.currentProduct.price
  });

  localStorage.setItem("cart", JSON.stringify(cart));
  alert("Added to cart");
  updateNav();
}

function loadCart() {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  const container = document.getElementById("cartItems");
  const totalEl = document.getElementById("cart-total");

  if (cart.length === 0) {
    container.innerHTML = "<p>Your cart is empty.</p>";
    totalEl.innerText = "Total: $0.00";
    return;
  }

  let total = 0;
  container.innerHTML = cart.map((item, index) => {
    total += item.price;
    return `
      <div class="cart-item">
        <div style="font-weight: 500; color: var(--dark);">${item.name}</div>
        <div style="display:flex; gap: 1rem; align-items:center;">
          <div style="font-weight: 600; color: var(--primary);">$${item.price.toFixed(2)}</div>
          <button onclick="removeFromCart(${index})" style="background:none; border:none; color: #EF4444; font-size: 1.2rem; cursor:pointer;" title="Remove">&times;</button>
        </div>
      </div>
    `;
  }).join("");

  totalEl.innerText = `Total: $${total.toFixed(2)}`;
}

function removeFromCart(index) {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  cart.splice(index, 1);
  localStorage.setItem("cart", JSON.stringify(cart));
  loadCart();
  updateNav();
}

async function checkout() {
  const token = getToken();
  if (!token) {
    alert("Please login to checkout!");
    window.location = "login.html";
    return;
  }

  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  if (cart.length === 0) { alert("Cart is empty"); return; }

  const totalAmount = cart.reduce((sum, item) => sum + item.price, 0);

  const res = await fetch(`${API}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({
      items: cart,
      totalAmount: totalAmount
    })
  });

  if (res.ok) {
    alert("Order placed successfully!");
    localStorage.removeItem("cart");
    window.location = "index.html";
  } else {
    alert("Checkout failed. Please try again.");
  }
}

// --- Auth Requests ---
async function register() {
  const reqName = document.getElementById('name').value;
  const reqEmail = document.getElementById('email').value;
  const reqPass = document.getElementById('password').value;

  const res = await fetch(`${API}/users/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: reqName, email: reqEmail, password: reqPass })
  });

  if (res.ok) {
    alert("Registered! Please login.");
    window.location = "login.html";
  } else {
    alert("Registration failed");
  }
}

async function login() {
  const reqEmail = document.getElementById('email').value;
  const reqPass = document.getElementById('password').value;

  const res = await fetch(`${API}/users/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: reqEmail, password: reqPass })
  });

  if (!res.ok) {
    alert("Invalid credentials.");
    return;
  }

  const data = await res.json();
  localStorage.setItem("token", data.token);
  localStorage.setItem("user", JSON.stringify(data.user));
  window.location = "index.html";
}

// --- Initialization ---
document.addEventListener("DOMContentLoaded", () => {
  updateNav();
  if (document.getElementById("products")) loadProducts();
  if (document.getElementById("product-img")) loadProductDetails();
  if (document.getElementById("cartItems")) loadCart();
});