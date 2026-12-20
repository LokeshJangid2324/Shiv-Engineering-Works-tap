import { auth, db, storage } from "../firebase.js";
import { ADMIN_UID } from "../firebase-config.js";
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

const $ = id => document.getElementById(id);
const loginPanel = $("loginPanel"), dashboard = $("dashboardPanel"), form = $("productForm");
let products = [];

$("loginForm").addEventListener("submit", async e => {
  e.preventDefault(); $("loginMessage").textContent = "Signing in...";
  try {
    const credential = await signInWithEmailAndPassword(auth, $("adminEmail").value.trim(), $("adminPassword").value);
    if (!ADMIN_UID || ADMIN_UID.startsWith("PASTE_") || credential.user.uid !== ADMIN_UID) {
      await signOut(auth);
      throw new Error("This account is not authorised as the website administrator. Check ADMIN_UID in js/firebase-config.js.");
    }
  } catch (err) { $("loginMessage").textContent = friendlyError(err); }
});

onAuthStateChanged(auth, async user => {
  if (user && ADMIN_UID && !ADMIN_UID.startsWith("PASTE_") && user.uid === ADMIN_UID) {
    loginPanel.hidden = true; dashboard.hidden = false; await loadProducts();
  } else { loginPanel.hidden = false; dashboard.hidden = true; }
});
$("logoutBtn").addEventListener("click", () => signOut(auth));
$("resetFormBtn").addEventListener("click", resetForm);
$("adminSearch").addEventListener("input", renderAdminList);

form.addEventListener("submit", async e => {
  e.preventDefault();
  const user = auth.currentUser;
  if (!user || user.uid !== ADMIN_UID) return setMessage("Please sign in with the authorised admin account.");
  const id = $("productId").value;
  const file = $("productImage").files[0];
  if (file && file.size > 5 * 1024 * 1024) return setMessage("Photo must be 5 MB or smaller.");
  $("saveProductBtn").disabled = true; $("saveProductBtn").textContent = "Saving...";
  try {
    let imageUrl = id ? products.find(p => p.id === id)?.imageUrl || "" : "";
    let imagePath = id ? products.find(p => p.id === id)?.imagePath || "" : "";
    if (file) {
      const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      imagePath = `products/${user.uid}/${safeName}`;
      const imageRef = ref(storage, imagePath);
      await uploadBytes(imageRef, file, { contentType: file.type });
      imageUrl = await getDownloadURL(imageRef);
    }
    const data = {
      name: $("productName").value.trim(),
      category: $("productCategory").value,
      description: $("productDescription").value.trim(),
      sizes: $("productSizes").value.trim(),
      availability: $("productAvailability").value,
      price: $("productPrice").value === "" ? null : Number($("productPrice").value),
      showPrice: $("showPrice").checked && $("productPrice").value !== "",
      imageUrl, imagePath, active: true, updatedAt: serverTimestamp()
    };
    if (id) await updateDoc(doc(db, "products", id), data);
    else await addDoc(collection(db, "products"), { ...data, createdAt: serverTimestamp() });
    setMessage("Product saved successfully."); resetForm(); await loadProducts();
  } catch (err) { setMessage(friendlyError(err)); }
  finally { $("saveProductBtn").disabled = false; $("saveProductBtn").textContent = "Save product"; }
});

async function loadProducts() {
  try {
    const snap = await getDocs(query(collection(db, "products"), orderBy("updatedAt", "desc")));
    products = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    $("totalProducts").textContent = products.length;
    $("inStockProducts").textContent = products.filter(p => p.availability !== "Out of Stock").length;
    $("totalCategories").textContent = new Set(products.map(p => p.category)).size;
    renderAdminList();
  } catch (err) { $("adminProductList").textContent = friendlyError(err); }
}
function renderAdminList() {
  const term = $("adminSearch").value.toLowerCase();
  const filtered = products.filter(p => `${p.name} ${p.category}`.toLowerCase().includes(term));
  $("adminProductList").innerHTML = filtered.length ? filtered.map(p => `<article class="admin-product"><div class="admin-thumb">${p.imageUrl ? `<img src="${esc(p.imageUrl)}" alt="">` : "SEW"}</div><div class="admin-product-info"><b>${esc(p.name)}</b><span>${esc(p.category)} · ${esc(p.availability)}</span><small>${p.showPrice && p.price !== null ? "₹" + Number(p.price).toLocaleString("en-IN") : "Price on request"}</small></div><div class="admin-product-actions"><button data-edit="${p.id}">Edit</button><button data-delete="${p.id}" class="delete-btn">Delete</button></div></article>`).join("") : '<p class="muted">No products yet. Add your first product using the form.</p>';
  $("adminProductList").querySelectorAll("[data-edit]").forEach(b => b.addEventListener("click", () => editProduct(b.dataset.edit)));
  $("adminProductList").querySelectorAll("[data-delete]").forEach(b => b.addEventListener("click", () => removeProduct(b.dataset.delete)));
}
function editProduct(id) {
  const p = products.find(x => x.id === id); if (!p) return;
  $("productId").value = p.id; $("productName").value = p.name || ""; $("productCategory").value = p.category || "Other";
  $("productDescription").value = p.description || ""; $("productSizes").value = p.sizes || ""; $("productAvailability").value = p.availability || "Available";
  $("productPrice").value = p.price ?? ""; $("showPrice").checked = !!p.showPrice; $("formTitle").textContent = "Edit product";
  window.scrollTo({ top: 0, behavior: "smooth" });
}
async function removeProduct(id) {
  const p = products.find(x => x.id === id); if (!p || !confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
  try {
    await deleteDoc(doc(db, "products", id));
    if (p.imagePath) { try { await deleteObject(ref(storage, p.imagePath)); } catch (e) { console.warn("Photo cleanup skipped", e); } }
    await loadProducts();
  } catch (err) { alert(friendlyError(err)); }
}
function resetForm() { form.reset(); $("productId").value = ""; $("formTitle").textContent = "Add a product"; $("formMessage").textContent = ""; }
function setMessage(msg) { $("formMessage").textContent = msg; }
function friendlyError(err) { return err?.code === "auth/invalid-credential" ? "Email or password is incorrect." : (err?.message || "Something went wrong. Please try again."); }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
