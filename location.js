import { businessDetails } from "./firebase-config.js";

document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("menuToggle")?.addEventListener("click", () => document.getElementById("mainNav")?.classList.toggle("nav-open"));

const phone = businessDetails.phone;
const address = businessDetails.address;
const mapQuery = businessDetails.mapQuery;
const phoneEl = document.getElementById("contactPhone");
const addressEl = document.getElementById("contactAddress");
const mapAddress = document.getElementById("mapAddress");
if (phoneEl) phoneEl.textContent = phone.replace(/^91/, "+91 ");
if (addressEl) addressEl.textContent = address;
if (mapAddress) mapAddress.textContent = address;

const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery)}`;
const directions = document.getElementById("directionsLink");
if (directions) directions.href = directionsUrl;
const homeDirections = document.getElementById("homeDirections");
if (homeDirections) homeDirections.href = directionsUrl;

const whatsapp = document.getElementById("contactWhatsApp");
if (whatsapp) whatsapp.href = `https://wa.me/${phone}?text=${encodeURIComponent(businessDetails.whatsappMessage)}`;

const mapFrame = document.getElementById("mapFrame");
if (mapFrame && mapQuery && !mapQuery.startsWith("ADD YOUR")) {
  const iframe = document.createElement("iframe");
  iframe.src = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`;
  iframe.title = "Shiv Engineering Works location map";
  iframe.loading = "lazy";
  iframe.referrerPolicy = "no-referrer-when-downgrade";
  iframe.allowFullscreen = true;
  mapFrame.replaceChildren(iframe);
}
