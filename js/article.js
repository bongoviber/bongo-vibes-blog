import { db } from "./firebase.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const box = document.getElementById("articleContent");
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const articleId = new URLSearchParams(location.search).get("id");
const ARTICLE_CACHE_KEY = "bvb_public_news_cache_v1";
function findCachedArticle(id) {
  try {
    const cache=JSON.parse(localStorage.getItem(ARTICLE_CACHE_KEY)||"null");
    return Array.isArray(cache?.posts) ? cache.posts.find(post=>post.id===id) : null;
  } catch { return null; }
}
function lightImageUrl(value) {
  try { const u=new URL(value,location.href); if(u.hostname==="images.unsplash.com"){u.searchParams.set("auto","format");u.searchParams.set("fit","crop");u.searchParams.set("w","1100");u.searchParams.set("q","70");} return u.href; }
  catch { return value; }
}

function showMessage(title, message, retry=false) {
  box.innerHTML = `<h2>${esc(title)}</h2><p>${esc(message)}</p>${retry?'<button class="btn btn-small" id="retryArticle" type="button">Jaribu tena</button>':''}`;
  document.getElementById("retryArticle")?.addEventListener("click", loadArticle);
}

async function copyArticleLink() {
  const url = location.href;
  try {
    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(url);
    else {
      const field = document.createElement("textarea"); field.value = url; field.style.position = "fixed"; field.style.opacity = "0";
      document.body.appendChild(field);
      try { field.select(); if (!document.execCommand("copy")) throw new Error("copy unavailable"); }
      finally { field.remove(); }
    }
    const status = document.getElementById("shareStatus"); if (status) status.textContent = "Kiungo kimenakiliwa.";
  } catch { const status = document.getElementById("shareStatus"); if (status) status.textContent = "Imeshindikana kunakili. Nakili kiungo kutoka kwenye browser."; }
}

async function loadArticle() {
  if (!articleId) { showMessage("Makala haijapatikana", "Kiungo hiki hakina utambulisho wa makala."); return; }
  const cachedPost=findCachedArticle(articleId);
  if (cachedPost?.published === true) renderArticle(cachedPost);
  else box.innerHTML = '<p class="loading-card">Inapakia makala...</p>';
  try {
    const snap = await getDoc(doc(db, "posts", articleId));
    if (!snap.exists() || snap.data().published !== true) { if(!cachedPost) showMessage("Makala haijapatikana", "Makala hii haipo au bado haijachapishwa."); return; }
    const p = snap.data();
    renderArticle(p);
  } catch (error) {
    console.error("Article loading error:", error);
    if (!cachedPost) showMessage("Imeshindikana kupakia makala", "Angalia muunganisho wa intaneti kisha ujaribu tena.", true);
  }
}

function renderArticle(p) {
    const title = String(p.title || "Bongo Vibes Blog");
    document.title = `${title} | Bongo Vibes Blog`;
    const date = p.createdAt?.toDate ? p.createdAt.toDate().toLocaleDateString("sw-TZ") : (p.createdAt?.seconds ? new Date(p.createdAt.seconds*1000).toLocaleDateString("sw-TZ") : "");
    const shareText = encodeURIComponent(`${title} — Bongo Vibes Blog`);
    const shareUrl = encodeURIComponent(location.href);
    box.innerHTML = `
      <span class="tag">${esc(p.category || "Habari")}</span>
      <h1>${esc(title)}</h1>
      <p class="meta">Na ${esc(p.author || "Bongo Vibes Desk")} · ${esc(date)}</p>
      ${p.imageUrl ? `<img class="article-cover" src="${esc(lightImageUrl(p.imageUrl))}" alt="${esc(title)}" loading="eager" fetchpriority="high" decoding="async">` : ""}
      <div class="article-share" aria-label="Shiriki makala">
        <strong>Shiriki makala:</strong>
        <button class="btn btn-small" id="shareNative" type="button">Shiriki</button>
        <button class="btn btn-small btn-outline" id="copyArticle" type="button">Nakili kiungo</button>
        <a class="btn btn-small btn-outline" href="https://wa.me/?text=${shareText}%20${shareUrl}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
        <span id="shareStatus" class="meta" role="status" aria-live="polite"></span>
      </div>
      <div class="ad-slot article-ad"><span class="ad-label">ADVERTISEMENT</span><h3>Tangaza biashara yako nasi</h3><p>Fikia wasomaji wa Bongo Vibes Blog.</p><a class="side-link" href="advertise.html">Tangaza nasi →</a></div>
      <div class="body-copy">${esc(p.content).replace(/\n/g, "<br>")}</div>
      <p><a class="side-link" href="index.html">← Rudi kwenye habari</a></p>`;
    const cover = box.querySelector(".article-cover");
    if (cover) cover.onerror = () => cover.remove();
    document.getElementById("copyArticle")?.addEventListener("click", copyArticleLink);
    document.getElementById("shareNative")?.addEventListener("click", async () => {
      if (navigator.share) { try { await navigator.share({title, text: title, url: location.href}); } catch (e) { if (e?.name !== "AbortError") document.getElementById("shareStatus").textContent = "Imeshindikana kushiriki."; } }
      else await copyArticleLink();
    });
}

/* end article renderer */

loadArticle();
document.getElementById("year").textContent = new Date().getFullYear();
