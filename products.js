import { db } from "./firebase.js";
import { businessDetails } from "./firebase-config.js";
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const grid = document.getElementById("productGrid");
let allProducts = [];
let selectedCategory = new URLSearchParams(location.search).get("category") || "All";
const search = document.getElementById("productSearch");

document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("menuToggle")?.addEventListener("click", () => document.getElementById("mainNav")?.classList.toggle("nav-open"));
document.querySelectorAll(".filter-btn").forEach(btn => btn.addEventListener("click", () => {
  selectedCategory = btn.dataset.category;
  document.querySelectorAll(".filter-btn").forEach(b => b.classList.toggle("active", b === btn));
  render();
}));
search?.addEventListener("input", render);

try {
  const q = query(collection(db, "products"), where("active", "==", true));
  const snap = await getDocs(q);
  allProducts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  if (selectedCategory !== "All") {
    const target = [...document.querySelectorAll(".filter-btn")].find(b => b.dataset.category === selectedCategory);
    if (target) target.click(); else render();
  } else render();
} catch (error) {
  grid.innerHTML = '<div class="empty-state"><h3>Catalogue setup in progress</h3><p>Our product list will appear here once the website database is connected. Please contact us for product details.</p></div>';
  console.error(error);
}

function render() {
  if (!grid) return;
  const term = (search?.value || "").toLowerCase().trim();
  const items = allProducts.filter(p => (selectedCategory === "All" || p.category === selectedCategory) && `${p.name} ${p.description} ${p.category}`.toLowerCase().includes(term));
  if (!items.length) { grid.innerHTML = '<div class="empty-state"><h3>No products found</h3><p>Try another category or contact us for made-to-order work.</p></div>'; return; }
  grid.innerHTML = items.map(p => {
    const price = p.showPrice && p.price !== null && p.price !== undefined ? `₹${Number(p.price).toLocaleString("en-IN")}` : "Price on request";
    return `<article class="product-card"><div class="product-photo">${p.imageUrl ? `<img src="${esc(p.imageUrl)}" alt="${esc(p.name)}" loading="lazy">` : '<span>PRODUCT PHOTO</span>'}</div><div class="product-card-body"><div class="product-meta"><span>${esc(p.category || "Other")}</span><span>${esc(p.availability || "Enquire")}</span></div><h3>${esc(p.name)}</h3><p>${esc(p.description || "")}</p><div class="size-line"><b>Size:</b> ${esc(p.sizes || "Ask for available sizes")}</div><div class="product-bottom"><b>${price}</b><a href="https://wa.me/${businessDetails.phone}?text=${encodeURIComponent(`Hello, I am interested in ${p.name}. Please share details.`)}" target="_blank" rel="noopener">Enquire ↗</a></div></div></article>`;
  }).join("");
}
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
