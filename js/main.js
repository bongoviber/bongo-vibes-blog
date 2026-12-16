import { db } from "./firebase.js";
import { getInFeedPromotions } from "./ads.js";
import {
  collection, getDocs, query, where, limit
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const $ = id => document.getElementById(id);

let allPosts = [], slides = [], slideIndex = 0;
let activeCategory = new URLSearchParams(location.search).get("category") || "All";
let searchTerm = "";
let promotions = { ads: [], offers: [] };
let promoLoaded = false;

const fallbackImage = "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=70";
const CACHE = "bvb_public_news_cache_v1";
const TTL = 300000;
let newsRequest = null;

const safe = v => String(v ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[c]));

function optimizedImageUrl(value, width=900) {
  try {
    const u = new URL(value, location.href);
    if (u.hostname === "images.unsplash.com") {
      u.searchParams.set("auto", "format");
      u.searchParams.set("fit", "crop");
      u.searchParams.set("w", width);
      u.searchParams.set("q", "70");
    }
    return u.href;
  } catch {
    return value || fallbackImage;
  }
}

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE) || "null");
  } catch {
    return null;
  }
}

function writeCache(posts) {
  try {
    const compact = posts.map(p => ({
      ...p,
      createdAt: p.createdAt?.seconds != null
        ? { seconds: p.createdAt.seconds } : null
    }));
    localStorage.setItem(CACHE, JSON.stringify({
      savedAt: Date.now(), posts: compact
    }));
  } catch {}
}

const imageFor = p => optimizedImageUrl(p.imageUrl || fallbackImage);

const dateFor = p => {
  const d = p.createdAt?.toDate
    ? p.createdAt.toDate()
    : p.createdAt?.seconds
      ? new Date(p.createdAt.seconds * 1000) : null;

  return d ? d.toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric"
  }) : "Karibuni";
};

const articleUrl = id => `article.html?id=${encodeURIComponent(id)}`;

$("today").textContent = new Date().toLocaleDateString("en-GB", {
  weekday: "short", day: "numeric", month: "short", year: "numeric"
});

$("year").textContent = new Date().getFullYear();

function renderSlides() {
  if (!slides.length) return;

  const p = slides[slideIndex];

  $("heroTitle").textContent = p.title;
  $("heroExcerpt").textContent = p.excerpt;
  $("heroCategory").textContent = p.category || "HABARI";

  $("heroImage").onerror = () => {
    $("heroImage").onerror = null;
    $("heroImage").src = fallbackImage;
  };

  $("heroImage").src = imageFor(p);
  $("heroImage").alt = p.title || "Bongo Vibes Blog";

  $("heroLink").href = articleUrl(p.id);
  $("heroImageLink").href = articleUrl(p.id);

  $("dots").innerHTML = slides.map((_, i) =>
    `<button aria-label="Slide ${i+1}" class="${i===slideIndex?"active":""}" data-slide="${i}"></button>`
  ).join("");

  $("dots").querySelectorAll("button").forEach(b =>
    b.addEventListener("click", () => {
      slideIndex = Number(b.dataset.slide);
      renderSlides();
    })
  );
}

function featureCard(p) {
  return `<a class="feature-card" href="${articleUrl(p.id)}">
    <img src="${safe(imageFor(p))}" alt="${safe(p.title)}" loading="lazy">
    <div class="feature-copy">
      <span class="tag">${safe(p.category)}</span>
      <h3>${safe(p.title)}</h3>
      <p>${safe(p.excerpt)}</p>
      <span class="meta">${dateFor(p)} · ${safe(p.author || "Bongo Vibes Desk")}</span>
    </div>
  </a>`;
}

function miniCard(p) {
  return `<a class="mini-post" href="${articleUrl(p.id)}">
    <img src="${safe(imageFor(p))}" alt="" loading="lazy">
    <div>
      <span class="tag">${safe(p.category)}</span>
      <h3>${safe(p.title)}</h3>
      <small class="meta">${dateFor(p)}</small>
    </div>
  </a>`;
}

function articleCard(p) {
  return `<article class="article-card">
    <a href="${articleUrl(p.id)}">
      <img src="${safe(imageFor(p))}" alt="${safe(p.title)}" loading="lazy">
    </a>
    <div class="card-body">
      <span class="tag">${safe(p.category)}</span>
      <h3><a href="${articleUrl(p.id)}">${safe(p.title)}</a></h3>
      <p>${safe(p.excerpt)}</p>
      <div class="meta">${dateFor(p)} · ${safe(p.author || "Bongo Vibes Desk")}</div>
      <p><a class="read-more" href="${articleUrl(p.id)}">Soma zaidi →</a></p>
    </div>
  </article>`;
}

function adCard(ad) {
  return `<article class="article-card infeed-promo" style="grid-column:1/-1">
    <div class="card-body">
      <span class="ad-label">ADVERTISEMENT</span>
      ${ad.imageUrl ? `<a href="${safe(ad.link || "#")}" target="_blank" rel="sponsored noopener">
        <img src="${safe(ad.imageUrl)}" alt="${safe(ad.title)}" loading="lazy">
      </a>` : ""}
      <span class="tag">${safe(ad.business || "Sponsored")}</span>
      <h3>${safe(ad.title || "Advertisement")}</h3>
      <p>${safe(ad.description || "")}</p>
      ${ad.link ? `<a class="read-more" href="${safe(ad.link)}" target="_blank" rel="sponsored noopener">Discover more →</a>` : ""}
    </div>
  </article>`;
}

function affiliateCard(p) {
  const name = p.name || p.productName || p.title || "Recommended product";
  const image = p.image || p.imageUrl || "";
  const link = p.url || p.affiliateUrl || p.link || "#";
  const price = p.price ? `<p><b>TZS ${safe(Number(p.price).toLocaleString("en-US"))}</b></p>` : "";

  return `<article class="article-card infeed-promo affiliate-promo" style="grid-column:1/-1">
    <div class="card-body">
      <span class="ad-label">AFFILIATE RECOMMENDATION</span>
      ${image ? `<a href="${safe(link)}" target="_blank" rel="sponsored noopener">
        <img src="${safe(image)}" alt="${safe(name)}" loading="lazy">
      </a>` : ""}
      <span class="tag">${safe(p.network || p.category || "Partner product")}</span>
      <h3>${safe(name)}</h3>
      <p>${safe(p.description || "")}</p>
      ${price}
      <a class="btn btn-small" href="${safe(link)}" target="_blank" rel="sponsored noopener">Shop Now →</a>
    </div>
  </article>`;
}

function renderFeed(posts) {
  const items = [];
  let adIndex = 0, offerIndex = 0;

  posts.forEach((p, i) => {
    items.push(articleCard(p));

    if ((i + 1) % 2 !== 0) return;

    // Alternate advertisements and affiliate products.
    const useAd = (i + 1) % 4 === 2;

    if (useAd && promotions.ads.length) {
      items.push(adCard(promotions.ads[adIndex++ % promotions.ads.length]));
    } else if (promotions.offers.length) {
      items.push(affiliateCard(promotions.offers[offerIndex++ % promotions.offers.length]));
    } else if (promotions.ads.length) {
      items.push(adCard(promotions.ads[adIndex++ % promotions.ads.length]));
    }
  });

  $("articlesGrid").innerHTML = items.join("");
}

function render() {
  const featured = allPosts.filter(p => p.featured).slice(0, 4);
  slides = featured.length ? featured : allPosts.slice(0, 4);

  if (slideIndex >= slides.length) slideIndex = 0;
  renderSlides();

  const top = allPosts.slice(0, 4);

  $("featuredGrid").innerHTML = top.length
    ? `${featureCard(top[0])}<div class="feature-list">${top.slice(1).map(miniCard).join("")}</div>`
    : "<p class='loading-card'>Bado hakuna habari.</p>";

  const trending = allPosts.slice(0, 5);

  $("trendingList").innerHTML = trending.length
    ? trending.map((p, i) =>
      `<a class="trend-item" href="${articleUrl(p.id)}">
        <span class="trend-num">${i+1}</span>
        <div><h4>${safe(p.title)}</h4><small>${safe(p.category)} · ${dateFor(p)}</small></div>
      </a>`).join("")
    : "<p class='muted'>Hakuna habari bado.</p>";

  const filtered = allPosts.filter(p =>
    (activeCategory === "All" || p.category === activeCategory) &&
    `${p.title} ${p.excerpt} ${p.content} ${p.category}`.toLowerCase().includes(searchTerm)
  );

  renderFeed(filtered);

  $("emptyState").hidden = filtered.length > 0;

  if ($("resultsCount")) {
    $("resultsCount").textContent =
      `${filtered.length} ${filtered.length === 1 ? "makala limepatikana" : "makala yamepatikana"}`;
  }

  $("ticker").textContent = allPosts.slice(0, 5).map(p => p.title).join(" • ") ||
    "Karibu Bongo Vibes Blog — habari mpya zinaendelea kupakiwa.";
}

function setCategory(cat) {
  activeCategory = cat;
  document.querySelectorAll("[data-category]").forEach(b =>
    b.classList.toggle("selected", b.dataset.category === cat)
  );
  render();
}

document.querySelectorAll("#categoryPills button").forEach(b =>
  b.addEventListener("click", () => setCategory(b.dataset.category))
);

document.querySelectorAll(".nav [data-category]").forEach(a =>
  a.addEventListener("click", () => setCategory(a.dataset.category))
);

$("clearFilter").addEventListener("click", () => {
  searchTerm = "";
  $("searchInput").value = "";
  setCategory("All");
});

function search() {
  searchTerm = $("searchInput").value.trim().toLowerCase();
  $("latest").scrollIntoView({ behavior: "smooth" });
  render();
}

$("searchBtn").addEventListener("click", search);

$("searchInput").addEventListener("keydown", e => {
  if (e.key === "Enter") search();
});

$("prevSlide").addEventListener("click", () => {
  if (slides.length) {
    slideIndex = (slideIndex - 1 + slides.length) % slides.length;
    renderSlides();
  }
});

$("nextSlide").addEventListener("click", () => {
  if (slides.length) {
    slideIndex = (slideIndex + 1) % slides.length;
    renderSlides();
  }
});

setInterval(() => {
  if (slides.length > 1) {
    slideIndex = (slideIndex + 1) % slides.length;
    renderSlides();
  }
}, 6000);

$("newsletterForm").addEventListener("submit", e => {
  e.preventDefault();
  $("newsletterMessage").textContent =
    "Asante! Newsletter bado inahitaji kuunganishwa na huduma ya email.";
});

function showLoadError(message) {
  $("featuredGrid").innerHTML =
    `<div class="loading-card"><p>${safe(message)}</p><button id="retryNews" class="btn btn-small">Jaribu tena</button></div>`;

  $("articlesGrid").innerHTML = "";
  $("trendingList").innerHTML = "<p class='muted'>Habari hazijaweza kupakiwa.</p>";

  $("retryNews")?.addEventListener("click", () => loadNews(true));
}

async function loadNews(forceRefresh = false) {
  if (newsRequest) return newsRequest;

  const cached = readCache();
  const fresh = cached && Date.now() - cached.savedAt < TTL;

  if (!forceRefresh && cached?.posts?.length) {
    allPosts = cached.posts;
    render();
  } else if (!allPosts.length) {
    $("featuredGrid").innerHTML = "<div class='loading-card'>Inapakia habari...</div>";
    $("articlesGrid").innerHTML = "<div class='loading-card'>Inapakia makala...</div>";
  }

  if (fresh && !forceRefresh) return;

  newsRequest = (async () => {
    try {
      const q = query(
        collection(db, "posts"),
        where("published", "==", true),
        limit(24)
      );

      const snap = await getDocs(q);

      allPosts = snap.docs.map(d => ({ id: d.id, ...d.data() }));

      allPosts.sort((a, b) =>
        (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
      );

      writeCache(allPosts);
      render();

    } catch (error) {
      console.error("News loading error:", error);

      if (!allPosts.length) {
        showLoadError("Habari hazijaweza kupakiwa. Angalia internet kisha ujaribu tena.");
      }
    } finally {
      newsRequest = null;
    }
  })();

  return newsRequest;
}

// Load advertisements and affiliate products independently of news.
getInFeedPromotions().then(data => {
  promotions = data;
  promoLoaded = true;
  if (allPosts.length) render();
});

loadNews();