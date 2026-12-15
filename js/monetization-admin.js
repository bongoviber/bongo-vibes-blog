import { auth, db, ADMIN_UID } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp, updateDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
const $ = id => document.getElementById(id);
const money = value => new Intl.NumberFormat("en-TZ", { maximumFractionDigits: 0 }).format(Number(value) || 0);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let allowed = false, revenueCache = [], affiliateCache = [];
const say = (id, text) => { if ($(id)) $(id).textContent = text; };
const render = (id, html) => { if ($(id)) $(id).innerHTML = html; };
const today = new Date();
if ($("revenueDate")) $("revenueDate").value = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
onAuthStateChanged(auth, user => {
  allowed = !!user && user.uid === ADMIN_UID;
  if (allowed) refreshAll();
  else {
    say("revenueList", "Admin login required.");
    say("affiliateAdminList", "Admin login required.");
  }
});
async function refreshAll() { if (!allowed) return; await Promise.all([loadRevenue(), loadAffiliates()]); }
$("refreshMonetization")?.addEventListener("click", refreshAll);
$("refreshRevenue")?.addEventListener("click", loadRevenue);
async function loadRevenue() {
  if (!allowed) return;
  say("revenueList", "Loading income records...");
  try {
    const snap = await getDocs(query(collection(db, "revenueRecords"), orderBy("receivedAt", "desc")));
    revenueCache = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    const monthKey = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}`;
    const total = revenueCache.reduce((sum, r) => sum + Number(r.amount || 0), 0);
    const month = revenueCache.filter(r => String(r.date || "").startsWith(monthKey)).reduce((sum, r) => sum + Number(r.amount || 0), 0);
    say("revenueTotal", `TZS ${money(total)}`); say("revenueMonth", `TZS ${money(month)}`);
    render("revenueList", revenueCache.length ? revenueCache.map(r => `<article class="monetization-row"><div><strong>TZS ${money(r.amount)}</strong><p>${esc(r.source)} · ${esc(r.date)}${r.note ? ` · ${esc(r.note)}` : ""}</p></div><button type="button" data-delete-revenue="${esc(r.id)}" class="danger-small">Delete</button></article>`).join("") : "<p class='muted'>No income recorded yet.</p>");
    $("revenueList").querySelectorAll("[data-delete-revenue]").forEach(b => b.addEventListener("click", async () => { if (!confirm("Delete this income record?")) return; await deleteDoc(doc(db,"revenueRecords",b.dataset.deleteRevenue)); await loadRevenue(); }));
  } catch (error) { say("revenueList", `Could not load records: ${error.message}`); }
}
$("revenueForm")?.addEventListener("submit", async event => {
  event.preventDefault(); if (!allowed) return;
  const amount = Number($("revenueAmount").value), date = $("revenueDate").value;
  if (!Number.isSafeInteger(amount) || amount <= 0 || !date) { say("revenueMessage", "Enter a valid whole TZS amount and date."); return; }
  const button = $("saveRevenueBtn"); button.disabled = true;
  try {
    await addDoc(collection(db,"revenueRecords"), { source: $("revenueSource").value, amount, date, note: $("revenueNote").value.trim(), receivedAt: serverTimestamp(), createdAt: serverTimestamp() });
    $("revenueForm").reset(); $("revenueDate").value = date;
    say("revenueMessage", "Income record saved. Remember: only record money already received and verified."); await loadRevenue();
  } catch (error) { say("revenueMessage", `Could not save: ${error.message}`); }
  finally { button.disabled = false; }
});
async function loadAffiliates() {
  if (!allowed) return;
  say("affiliateAdminList", "Loading recommendations...");
  try {
    const snap = await getDocs(query(collection(db,"affiliateOffers"), orderBy("createdAt","desc")));
    affiliateCache = snap.docs.map(d => ({id:d.id,...d.data()}));
    say("affiliateCount", affiliateCache.filter(a => a.active).length);
    render("affiliateAdminList", affiliateCache.length ? affiliateCache.map(a => `<article class="monetization-row"><div><strong>${esc(a.name)}</strong><p>${esc(a.category)} · ${a.active ? "Public" : "Hidden"}</p></div><div class="row-actions"><button type="button" data-edit-affiliate="${esc(a.id)}">Edit</button><button type="button" data-toggle-affiliate="${esc(a.id)}">${a.active ? "Hide" : "Show"}</button><button type="button" data-delete-affiliate="${esc(a.id)}" class="danger-small">Delete</button></div></article>`).join("") : "<p class='muted'>No affiliate recommendations yet.</p>");
    $("affiliateAdminList").querySelectorAll("[data-edit-affiliate]").forEach(b => b.addEventListener("click", () => editAffiliate(b.dataset.editAffiliate)));
    $("affiliateAdminList").querySelectorAll("[data-toggle-affiliate]").forEach(b => b.addEventListener("click", async () => { const item=affiliateCache.find(x=>x.id===b.dataset.toggleAffiliate); if(item) { await updateDoc(doc(db,"affiliateOffers",item.id),{active:!item.active,updatedAt:serverTimestamp()}); await loadAffiliates(); } }));
    $("affiliateAdminList").querySelectorAll("[data-delete-affiliate]").forEach(b => b.addEventListener("click", async () => { if(confirm("Delete this recommendation?")){await deleteDoc(doc(db,"affiliateOffers",b.dataset.deleteAffiliate));await loadAffiliates();} }));
  } catch (error) { say("affiliateAdminList", `Could not load recommendations: ${error.message}`); }
}
function editAffiliate(id) {
const a = affiliateCache.find(x => x.id === id);
if (!a) return;

$("affiliateId").value = a.id;
$("affiliateName").value = a.name || "";
$("affiliateDescription").value = a.description || "";
$("affiliateImage").value = a.imageUrl || "";
$("affiliateUrl").value = a.url || "";
$("affiliateCategory").value = a.category || "Other";

$("affiliateNetwork").value = a.network || "MyShopii";
$("affiliatePrice").value = a.price || "";

$("affiliateActive").checked = !!a.active;

$("affiliateFormHeading").textContent = "✏️ Edit affiliate recommendation";
$("saveAffiliateBtn").textContent = "Save changes →";

$("affiliateForm").scrollIntoView({ behavior: "smooth" });
}



$("resetAffiliateBtn")?.addEventListener("click", resetAffiliate);

function resetAffiliate() {
  $("affiliateForm").reset();
  $("affiliateId").value = "";
  $("affiliateActive").checked = true;

  $("affiliateNetwork").value = "MyShopii";
  $("affiliatePrice").value = "";

  $("affiliateFormHeading").textContent = "🔗 Add affiliate recommendation";
  $("saveAffiliateBtn").textContent = "Save recommendation →";
}



$("affiliateForm")?.addEventListener("submit", async event => {
  event.preventDefault(); if (!allowed) return;
  const url=$("affiliateUrl").value.trim(), imageUrl=$("affiliateImage").value.trim();
  for (const candidate of [url,imageUrl]) { if(!candidate)continue; let parsed; try{parsed=new URL(candidate);}catch{say("affiliateMessage","Enter valid URLs.");return;} if(!["http:","https:"].includes(parsed.protocol)){say("affiliateMessage","Only HTTP or HTTPS links are allowed.");return;} }
  const button=$("saveAffiliateBtn"); button.disabled=true;
  try {
    
const data = {
  name: $("affiliateName").value.trim(),
  description: $("affiliateDescription").value.trim(),
  imageUrl,
  url,
  category: $("affiliateCategory").value,
  network: $("affiliateNetwork").value,
  price: Number($("affiliatePrice").value) || 0,
  currency: "TZS",
  active: $("affiliateActive").checked,
  updatedAt: serverTimestamp()
};


    const id=$("affiliateId").value;
    if(id) await updateDoc(doc(db,"affiliateOffers",id),data); else await addDoc(collection(db,"affiliateOffers"),{...data,createdAt:serverTimestamp()});
    say("affiliateMessage","Recommendation saved."); resetAffiliate(); await loadAffiliates();
  } catch(error){say("affiliateMessage",`Could not save: ${error.message}`);}
  finally{button.disabled=false;}
});
