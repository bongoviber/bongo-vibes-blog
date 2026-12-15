import { db } from "./firebase.js";
import {
collection,
getDocs,
query,
where
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const host = document.getElementById("affiliatePublicGrid");
const section = document.getElementById("affiliateRecommendations");

let allOffers = [];

const escapeHtml = value =>
String(value ?? "").replace(/[&<>"']/g, c => ({
"&": "&",
"<": "<",
">": ">",
'"': """,
"'": "'"
}[c]));

function safeHttpUrl(value) {
try {
const u = new URL(value);
return ["http:", "https:"].includes(u.protocol) ? u.href : "";
} catch {
return "";
}
}

const money = value =>
new Intl.NumberFormat("en-TZ", {
maximumFractionDigits: 0
}).format(Number(value) || 0);

function createAffiliateFilters() {
const controls = document.createElement("div");
controls.className = "affiliate-filters";

controls.innerHTML = `
<input
type="search"
id="affiliateSearch"
placeholder="Search products..."
aria-label="Search affiliate products"
>

<select id="affiliateCategoryFilter">
  <option value="All">All categories</option>
</select>

<select id="affiliateNetworkFilter">
  <option value="All">All networks</option>
</select>

`;

host.parentNode.insertBefore(controls, host);

const categories = [
...new Set(allOffers.map(o => o.category).filter(Boolean))
];

const networks = [
...new Set(allOffers.map(o => o.network).filter(Boolean))
];

const categorySelect = document.getElementById(
"affiliateCategoryFilter"
);

const networkSelect = document.getElementById(
"affiliateNetworkFilter"
);

categories.sort().forEach(category => {
categorySelect.add(new Option(category, category));
});

networks.sort().forEach(network => {
networkSelect.add(new Option(network, network));
});

document.getElementById("affiliateSearch")
.addEventListener("input", filterAffiliateOffers);

categorySelect.addEventListener(
"change",
filterAffiliateOffers
);

networkSelect.addEventListener(
"change",
filterAffiliateOffers
);
}

function filterAffiliateOffers() {
const search = document.getElementById(
"affiliateSearch"
).value.toLowerCase().trim();

const category = document.getElementById(
"affiliateCategoryFilter"
).value;

const network = document.getElementById(
"affiliateNetworkFilter"
).value;

const filtered = allOffers.filter(offer => {
const matchesSearch =
String(offer.name || "").toLowerCase().includes(search) ||
String(offer.description || "").toLowerCase().includes(search);

const matchesCategory =
  category === "All" || offer.category === category;

const matchesNetwork =
  network === "All" || offer.network === network;

return matchesSearch && matchesCategory && matchesNetwork;

});

renderAffiliateOffers(filtered);
}

function renderAffiliateOffers(offers) {
host.innerHTML = offers.map(offer => {
const href = safeHttpUrl(offer.url);
const image = safeHttpUrl(offer.imageUrl);

if (!href) return "";

const price = Number(offer.price) || 0;
const network = offer.network || "Affiliate Partner";

return `
  <article class="deal-card">
    ${image ? `
      <div class="deal-image">
        <img
          src="${escapeHtml(image)}"
          alt="${escapeHtml(offer.name)}"
          loading="lazy"
          onerror="this.remove()"
        >
      </div>
    ` : ""}

    <div class="deal-copy">
      <span class="tag">
        ${escapeHtml(offer.category || "Partner")}
      </span>

      <h3>${escapeHtml(offer.name)}</h3>
      <p>${escapeHtml(offer.description)}</p>

      <div class="affiliate-network">
        ${escapeHtml(network)}
      </div>

      ${price > 0 ? `
        <div class="affiliate-price">
          TZS ${money(price)}
        </div>
      ` : ""}

      <a
        href="${escapeHtml(href)}"
        target="_blank"
        rel="sponsored nofollow noopener noreferrer"
        class="affiliate-buy-button"
      >
        Buy Now →
      </a>
    </div>
  </article>
`;

}).join("");

if (!offers.length) {
host.innerHTML = "<p class="affiliate-empty"> No products found. Try another search or filter. </p>";
}
}

async function loadAffiliateOffers() {
if (!host || !section) return;

try {
const snap = await getDocs(
query(
collection(db, "affiliateOffers"),
where("active", "==", true)
)
);

allOffers = snap.docs
  .map(d => ({ id: d.id, ...d.data() }))
  .filter(offer => safeHttpUrl(offer.url));

if (!allOffers.length) return;

section.hidden = false;

createAffiliateFilters();
renderAffiliateOffers(allOffers);

} catch (error) {
console.warn(
"Affiliate offers could not load:",
error
);
}
}

loadAffiliateOffers();