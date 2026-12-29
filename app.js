import { db } from "../firebase.js";
import { businessDetails } from "../firebase-config.js";
import { collection, getDocs, query, where, limit } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";



document.addEventListener("DOMContentLoaded", () => {

    const loader = document.getElementById("loader");
    const progress = document.querySelector(".loading-progress");
    const percent = document.querySelector(".loading-percent");

    if (!loader) return;

    const start = Date.now();
    const duration = 5000;

    function updateLoader() {

        const elapsed = Date.now() - start;
        const value = Math.min(
            100,
            Math.floor((elapsed / duration) * 100)
        );

        if (progress) {
            progress.style.width = value + "%";
        }

        if (percent) {
            percent.textContent = value + "%";
        }

        if (elapsed < duration) {
            requestAnimationFrame(updateLoader);
        } else {
            loader.classList.add("hide-loader");

            setTimeout(() => {
                loader.style.display = "none";
            }, 850);
        }
    }

    updateLoader();

});

  document.getElementById("year") && (document.getElementById("year").textContent = new Date().getFullYear());
  const toggle = document.getElementById("menuToggle");
  toggle?.addEventListener("click", () => document.getElementById("mainNav")?.classList.toggle("nav-open"));
  const address = document.getElementById("homeAddress");
  if (address) address.textContent = businessDetails.address;
  const directions = document.getElementById("homeDirections");
  if (directions) directions.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(businessDetails.mapQuery)}`;
  loadFeatured();
});

async function loadFeatured() {
  const container = document.getElementById("featuredProducts");
  if (!container) return;
  try {
    const q = query(collection(db, "products"), where("active", "==", true), limit(3));
    const snap = await getDocs(q);
    if (snap.empty) { container.innerHTML = '<p class="muted">Our product catalogue is being updated. Please contact us for current designs.</p>'; return; }
    container.innerHTML = snap.docs.map(d => productCard(d.id, d.data())).join("");
  } catch (e) {
    container.innerHTML = '<p class="muted">Product catalogue will appear here after Firebase is configured.</p>';
    console.error(e);
  }
}
function productCard(id, p) {
  const price = p.showPrice && p.price !== null && p.price !== undefined ? `₹${Number(p.price).toLocaleString("en-IN")}` : "Price on request";
  const img = p.imageUrl || "";
  return `<article class="product-card"><div class="product-photo">${img ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(p.name || "Product")}" loading="lazy">` : '<span>PRODUCT PHOTO</span>'}</div><div class="product-card-body"><div class="product-meta"><span>${escapeHtml(p.category || "Other")}</span><span>${escapeHtml(p.availability || "Enquire")}</span></div><h3>${escapeHtml(p.name || "Product")}</h3><p>${escapeHtml(p.description || "")}</p><div class="product-bottom"><b>${price}</b><a href="${whatsappLink(p.name || "product")}" target="_blank" rel="noopener">Enquire ↗</a></div></div></article>`;
}
function whatsappLink(name) { return `https://wa.me/${businessDetails.phone}?text=${encodeURIComponent(`Hello, I am interested in ${name}. Please share details.`)}`; }
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
