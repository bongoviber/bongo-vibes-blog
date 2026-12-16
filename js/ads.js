import { db } from "./firebase.js";
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

let feedCache = null;

const live = ad => {
  const now = Date.now();
  const start = ad.startAt?.toDate?.().getTime() || 0;
  const end = ad.endAtExclusive?.toDate?.().getTime() || Infinity;
  return ad.active === true && start <= now && now < end;
};

export async function getInFeedPromotions() {
  if (feedCache) return feedCache;

  feedCache = (async () => {
    try {
      const [adsSnap, offersSnap] = await Promise.all([
        getDocs(query(collection(db, "advertisements"),
          where("active", "==", true),
          where("position", "==", "in_article"))),
        getDocs(collection(db, "affiliateOffers"))
      ]);

      const ads = adsSnap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(live);

      const offers = offersSnap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(p =>
          p.active === true ||
          p.isActive === true ||
          p.status === "active"
        );

      return { ads, offers };
    } catch (error) {
      console.error("In-feed promotions error:", error);
      feedCache = null;
      return { ads: [], offers: [] };
    }
  })();

  return feedCache;
}

export async function displayAds(placement) {
  const container = document.getElementById("ad-" + placement);
  if (!container) return;

  try {
    const snap = await getDocs(query(
      collection(db, "advertisements"),
      where("active", "==", true),
      where("position", "==", placement)
    ));

    const ads = snap.docs.map(d => d.data()).filter(live);
    if (!ads.length) return;

    container.replaceChildren();

    ads.forEach(ad => {
      const card = document.createElement("article");
      card.className = "public-advertisement";

      const label = document.createElement("span");
      label.className = "ad-label";
      label.textContent = "ADVERTISEMENT";

      const heading = document.createElement("h3");
      heading.textContent = ad.business || ad.title || "Sponsored";

      card.append(label, heading);

      if (ad.imageUrl) {
        const img = document.createElement("img");
        img.src = ad.imageUrl;
        img.alt = ad.title || "Advertisement";
        img.loading = "lazy";
        img.style.width = "100%";
        img.onerror = () => img.remove();
        card.appendChild(img);
      }

      if (ad.description) {
        const p = document.createElement("p");
        p.textContent = ad.description;
        card.appendChild(p);
      }

      if (ad.link) {
        const a = document.createElement("a");
        a.href = ad.link;
        a.target = "_blank";
        a.rel = "noopener noreferrer sponsored";
        a.textContent = ad.title || "Visit advertiser →";
        card.appendChild(a);
      }

      container.appendChild(card);
    });
  } catch (error) {
    console.error("Advertisement loading error:", error);
  }
}