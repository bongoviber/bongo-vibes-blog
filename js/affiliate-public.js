import { db } from "./firebase.js";
import {
  collection,
  getDocs,
  query,
  where
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const host = document.getElementById("affiliatePublicGrid");
const section = document.getElementById("affiliateRecommendations");

const escapeHtml = value =>
  String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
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

async function loadAffiliateOffers() {
  if (!host || !section) return;

  try {
    const snap = await getDocs(
      query(
        collection(db, "affiliateOffers"),
        where("active", "==", true)
      )
    );

    const offers = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .slice(0, 9);

    if (!offers.length) return;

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

    if (host.children.length) {
      section.hidden = false;
    }

  } catch (error) {
    console.warn("Affiliate offers could not load:", error);
  }
}

loadAffiliateOffers();