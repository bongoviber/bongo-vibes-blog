import { db } from "./firebase.js";
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Public ad query intentionally uses equality filters only, avoiding a composite
// Firestore index. Date scheduling is checked safely in the browser below.
export async function displayAds(placement) {
  const container = document.getElementById("ad-" + placement);
  if (!container) return;

  try {
    const adsQuery = query(
      collection(db, "advertisements"),
      where("active", "==", true),
      where("position", "==", placement)
    );
    const snapshot = await getDocs(adsQuery);
    const now = Date.now();
    const liveAds = snapshot.docs
      .map(docSnap => docSnap.data())
      .filter(ad => {
        const start = ad.startAt?.toDate ? ad.startAt.toDate().getTime() : 0;
        const end = ad.endAtExclusive?.toDate ? ad.endAtExclusive.toDate().getTime() : Infinity;
        return start <= now && now < end;
      });

    if (!liveAds.length) return; // Keep the existing house-ad/fallback content.

    container.replaceChildren();
    liveAds.forEach(ad => {
      const card = document.createElement("article");
      card.className = "public-advertisement";
      const label = document.createElement("span");
      label.className = "ad-label";
      label.textContent = "ADVERTISEMENT";
      card.appendChild(label);

      const heading = document.createElement("h3");
      heading.textContent = ad.business || "Sponsored";
      card.appendChild(heading);

      if (ad.imageUrl) {
        const image = document.createElement("img");
        image.src = ad.imageUrl;
        image.alt = ad.title || ad.business || "Advertisement";
        image.loading = "lazy";
        image.style.width = "100%";
        image.style.objectFit = "cover";
        image.style.objectPosition = "center";
        image.onerror = () => image.remove();
        card.appendChild(image);
      }
      if (ad.description) {
        const description = document.createElement("p");
        description.textContent = ad.description;
        card.appendChild(description);
      }
      if (ad.link) {
        const link = document.createElement("a");
        link.href = ad.link;
        link.target = "_blank";
        link.rel = "noopener noreferrer sponsored";
        link.textContent = ad.title || "Visit advertiser";
        card.appendChild(link);
      }
      container.appendChild(card);
    });
  } catch (error) {
    console.error("Advertisement loading error:", error);
    // Do not replace the site's normal content with a technical error.
  }
}
