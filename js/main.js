import { db } from "./firebase.js";
import { collection, getDocs, query, where, limit } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const $ = id => document.getElementById(id);
let allPosts = [], slides = [], slideIndex = 0, activeCategory = new URLSearchParams(location.search).get("category") || "All", searchTerm = "";
const fallbackImage = "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=70";
const NEWS_CACHE_KEY = "bvb_public_news_cache_v1";
const NEWS_CACHE_TTL = 5 * 60 * 1000;
let newsRequest = null;

// Keep remote images lighter when the source is Unsplash; leave other URLs untouched.
function optimizedImageUrl(value, width=900) {
  try {
    const url = new URL(value, location.href);
    if (url.hostname === "images.unsplash.com") {
      url.searchParams.set("auto", "format");
      url.searchParams.set("fit", "crop");
      url.searchParams.set("w", String(width));
      url.searchParams.set("q", "70");
    }
    return url.href;
  } catch { return value || fallbackImage; }
}
function readNewsCache() {
  try {
    const saved = JSON.parse(localStorage.getItem(NEWS_CACHE_KEY) || "null");
    if (!saved || !Array.isArray(saved.posts)) return null;
    return saved;
  } catch { return null; }
}
function writeNewsCache(posts) {
  try {
    const compact = posts.map(p => ({...p, createdAt: p.createdAt?.seconds != null ? {seconds:p.createdAt.seconds} : null}));
    localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify({savedAt:Date.now(), posts:compact}));
  } catch (error) { console.info("News cache unavailable (storage may be full):", error); }
}
const validCategories = ["All", "Music", "Entertainment", "Sports", "Lifestyle", "Technology", "World", "Business", "Education", "Health", "Travel", "News"];
if (!validCategories.includes(activeCategory)) activeCategory = "All";

const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const imageFor = p => optimizedImageUrl(p.imageUrl || fallbackImage, 900);
const dateFor = p => { const d=p.createdAt?.toDate ? p.createdAt.toDate() : (p.createdAt?.seconds ? new Date(p.createdAt.seconds*1000) : null); return d ? d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}) : "Karibuni"; };

$("today").textContent = new Date().toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
$("year").textContent = new Date().getFullYear();

function articleUrl(id){ return `article.html?id=${encodeURIComponent(id)}`; }
function renderSlides(){
  if(!slides.length){ $("heroTitle").innerHTML="Bongo na Dunia.<br><em>Habari kwa wakati!</em>"; $("heroExcerpt").textContent="Muziki, burudani, michezo, teknolojia na habari za kimataifa — sehemu moja."; $("heroLink").href="#latest"; $("heroImageLink").href="#latest"; return; }
  const p=slides[slideIndex];
  $("heroTitle").textContent=p.title;
  $("heroExcerpt").textContent=p.excerpt;
  $("heroCategory").textContent=p.category || "HABARI";
  $("heroImage").onerror=()=>{ $("heroImage").onerror=null; $("heroImage").src=fallbackImage; };
  $("heroImage").src=optimizedImageUrl(imageFor(p), 1100); $("heroImage").alt=p.title || "Bongo Vibes Blog";
  $("heroLink").href=articleUrl(p.id); $("heroImageLink").href=articleUrl(p.id);
  $("dots").innerHTML=slides.map((_,i)=>`<button aria-label="Slide ${i+1}" class="${i===slideIndex?"active":""}" data-slide="${i}"></button>`).join("");
  $("dots").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{slideIndex=Number(b.dataset.slide);renderSlides();}));
}
function featureCard(p){return `<a class="feature-card" href="${articleUrl(p.id)}"><img src="${safe(imageFor(p))}" alt="${safe(p.title)}" loading="lazy" decoding="async"><div class="feature-copy"><span class="tag">${safe(p.category)}</span><h3>${safe(p.title)}</h3><p>${safe(p.excerpt)}</p><span class="meta">${dateFor(p)} · ${safe(p.author||"Bongo Vibes Desk")}</span></div></a>`;}
function miniCard(p){return `<a class="mini-post" href="${articleUrl(p.id)}"><img src="${safe(imageFor(p))}" alt="" loading="lazy" decoding="async"><div><span class="tag">${safe(p.category)}</span><h3>${safe(p.title)}</h3><small class="meta">${dateFor(p)}</small></div></a>`;}
function articleCard(p){return `<article class="article-card"><a href="${articleUrl(p.id)}"><img src="${safe(imageFor(p))}" alt="${safe(p.title)}" loading="lazy" decoding="async"></a><div class="card-body"><span class="tag">${safe(p.category)}</span><h3><a href="${articleUrl(p.id)}">${safe(p.title)}</a></h3><p>${safe(p.excerpt)}</p><div class="meta">${dateFor(p)} · ${safe(p.author||"Bongo Vibes Desk")}</div><p><a class="read-more" href="${articleUrl(p.id)}">Soma zaidi →</a></p></div></article>`;}
function bindImageFallbacks(){
  document.querySelectorAll("#featuredGrid img, #articlesGrid img").forEach(img=>{
    img.onerror=()=>{ img.onerror=null; img.src=fallbackImage; };
  });
}
function render(){
  const featured=allPosts.filter(p=>p.featured).slice(0,4);
  slides=featured.length?featured:allPosts.slice(0,4);
  if(slideIndex>=slides.length)slideIndex=0; renderSlides();
  const top=allPosts.slice(0,4);
  $("featuredGrid").innerHTML=top.length?`${featureCard(top[0])}<div class="feature-list">${top.slice(1).map(miniCard).join("")}</div>`:"<p class='loading-card'>Bado hakuna habari. Admin anaweza kuchapisha makala ya kwanza.</p>";
  const trending=allPosts.slice(0,5);
  $("trendingList").innerHTML=trending.length?trending.map((p,i)=>`<a class="trend-item" href="${articleUrl(p.id)}"><span class="trend-num">${i+1}</span><div><h4>${safe(p.title)}</h4><small>${safe(p.category)} · ${dateFor(p)}</small></div></a>`).join(""):"<p class='muted'>Hakuna habari bado.</p>";
  const filtered=allPosts.filter(p=>(activeCategory==="All"||p.category===activeCategory)&&(`${p.title} ${p.excerpt} ${p.content} ${p.category}`).toLowerCase().includes(searchTerm));
  $("articlesGrid").innerHTML=filtered.map(articleCard).join("");
  $("emptyState").hidden=filtered.length>0;
  if($("resultsCount")) $("resultsCount").textContent = `${filtered.length} ${filtered.length===1?"makala limepatikana":"makala yamepatikana"}`;
  bindImageFallbacks();
  $("ticker").textContent=allPosts.slice(0,5).map(p=>p.title).join("  •  ")||"Karibu Bongo Vibes Blog — habari mpya zinaendelea kupakiwa.";
}
function setCategory(cat){activeCategory=cat;document.querySelectorAll("[data-category]").forEach(b=>b.classList.toggle("selected",b.dataset.category===cat));render();}
document.querySelectorAll("#categoryPills button").forEach(b=>b.addEventListener("click",()=>setCategory(b.dataset.category)));
document.querySelectorAll("#categoryPills button").forEach(b=>b.classList.toggle("selected",b.dataset.category===activeCategory));
document.querySelectorAll(".nav [data-category]").forEach(a=>a.addEventListener("click",()=>setCategory(a.dataset.category)));
$("clearFilter").addEventListener("click",()=>{searchTerm="";$("searchInput").value="";setCategory("All");});
function search(){searchTerm=$("searchInput").value.trim().toLowerCase();$("latest").scrollIntoView({behavior:"smooth"});render();}
$("searchBtn").addEventListener("click",search);$("searchInput").addEventListener("keydown",e=>{if(e.key==="Enter")search();});
$("prevSlide").addEventListener("click",()=>{if(slides.length){slideIndex=(slideIndex-1+slides.length)%slides.length;renderSlides();}});
$("nextSlide").addEventListener("click",()=>{if(slides.length){slideIndex=(slideIndex+1)%slides.length;renderSlides();}});
setInterval(()=>{if(slides.length>1){slideIndex=(slideIndex+1)%slides.length;renderSlides();}},6000);
$("newsletterForm").addEventListener("submit",e=>{e.preventDefault();$("newsletterMessage").textContent="Asante! Newsletter bado inahitaji kuunganishwa na huduma ya email kabla ya kupokea subscribers.";});
function showLoadError(message){
  const notice = `<div class="loading-card load-error"><p>${message}</p><button type="button" id="retryNews" class="btn btn-small">Jaribu tena</button></div>`;
  $("featuredGrid").innerHTML = notice;
  $("articlesGrid").innerHTML = "";
  $("trendingList").innerHTML = "<p class='muted'>Habari hazijaweza kupakiwa kwa sasa.</p>";
  $("retryNews")?.addEventListener("click", loadNews);
}

async function loadNews(forceRefresh=false){
  if (newsRequest) return newsRequest;
  const cached = readNewsCache();
  const cacheIsFresh = cached && (Date.now() - cached.savedAt < NEWS_CACHE_TTL);
  if (!forceRefresh && cached?.posts?.length) {
    allPosts = cached.posts;
    render(); // Show saved stories immediately while Firebase refreshes in the background.
  } else if (!allPosts.length) {
    $("featuredGrid").innerHTML = "<div class='loading-card'>Inapakia habari maarufu...</div>";
    $("articlesGrid").innerHTML = "<div class='loading-card'>Inapakia makala...</div>";
  }
  if (cacheIsFresh && !forceRefresh) return;

  newsRequest = (async () => {
    try {
      const q = query(collection(db,"posts"), where("published","==",true), limit(24));
      let timeoutId;
      const timeout = new Promise((_, reject) => { timeoutId=setTimeout(() => reject(new Error("timeout")), 10000); });
      const snap = await Promise.race([getDocs(q), timeout]).finally(() => clearTimeout(timeoutId));
      const freshPosts = snap.docs.map(d => ({id:d.id,...d.data()}));
      freshPosts.sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
      allPosts = freshPosts;
      writeNewsCache(allPosts);
      render();
    } catch(err) {
      console.error("News loading error:", err);
      if (!allPosts.length) showLoadError(err?.message === "timeout"
        ? "Mtandao unasuasua. Habari hazijaweza kupakiwa. Angalia internet kisha ujaribu tena."
        : "Habari hazijaweza kupakiwa. Tafadhali jaribu tena baada ya muda.");
    } finally { newsRequest = null; }
  })();
  return newsRequest;
}
loadNews();
