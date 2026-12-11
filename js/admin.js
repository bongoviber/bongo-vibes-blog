
import { auth, db, ADMIN_UID } from "./firebase.js";
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
const $=id=>document.getElementById(id);
let currentUser=null;
let cachedPosts=[];
const say=(id,msg)=>$(id).textContent=msg;
$("loginMessage").textContent = "Admin script loaded successfully.";
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();say("loginMessage","Inaingia...");try{await signInWithEmailAndPassword(auth,$("email").value,$("password").value); }catch(err){say("loginMessage",err.message);}});
$("logoutBtn").addEventListener("click",()=>signOut(auth));
onAuthStateChanged(auth,async user=>{
 currentUser=user;
 if(!user){$("loginPanel").hidden=false;$("dashboard").hidden=true;return;}
 if(user.uid!==ADMIN_UID){await signOut(auth);$("loginPanel").hidden=false;say("loginMessage","Akaunti hii haina ruhusa ya admin.");return;}
 $("loginPanel").hidden=true;$("dashboard").hidden=false;loadPosts();
});
function resetForm(){$("postForm").reset();$("postId").value="";$("author").value="Bongo Vibes Desk";$("published").checked=true;$("formHeading").textContent="➕ Ongeza habari mpya";$("saveBtn").textContent="Publish article →";say("postMessage","");}
$("resetBtn").addEventListener("click",resetForm);
$("refreshBtn").addEventListener("click",loadPosts);
async function loadPosts(){
 $("adminPosts").innerHTML="<p class='muted'>Inapakia...</p>";
 try{
  const snap=await getDocs(query(collection(db,"posts"),orderBy("createdAt","desc")));
  cachedPosts=snap.docs.map(d=>({id:d.id,...d.data()}));
  const total=cachedPosts.length,published=cachedPosts.filter(p=>p.published===true).length,drafts=total-published,featured=cachedPosts.filter(p=>p.featured===true).length;
  [["statTotalPosts",total],["statPublishedPosts",published],["statDraftPosts",drafts],["statFeaturedPosts",featured]].forEach(([id,value])=>{const el=$(id);if(el)el.textContent=value});
  renderPostList();
 }catch(e){console.error(e);$("adminPosts").textContent="Imeshindikana kusoma makala: "+e.message;}
}
function renderPostList(){
 const filter=$("postFilter")?.value||"all";
 const posts=cachedPosts.filter(p=>filter==="published"?p.published===true:filter==="draft"?p.published!==true:filter==="featured"?p.featured===true:true);
 $("adminPosts").innerHTML=posts.length?posts.map(p=>`<div class="admin-post"><h3>${esc(p.title)}</h3><p>${esc(p.category)} · ${p.published?"Published":"Draft"} · ${p.featured?"Featured":""}</p><button data-edit="${p.id}">Edit</button><button class="delete" data-delete="${p.id}">Delete</button></div>`).join(""):"<p class='muted'>No articles match this filter.</p>";
 $("adminPosts").querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>editPost(b.dataset.edit)));
 $("adminPosts").querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>removePost(b.dataset.delete)));
}
$("postFilter")?.addEventListener("change",renderPostList);

const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function editPost(id){
 const snap=await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js").then(m=>m.getDoc(m.doc(db,"posts",id)));
 if(!snap.exists())return;const p=snap.data();
 $("postId").value=id;$("title").value=p.title||"";$("excerpt").value=p.excerpt||"";$("category").value=p.category||"News";$("author").value=p.author||"Bongo Vibes Desk";$("content").value=p.content||"";$("imageUrl").value=p.imageUrl||"";$("featured").checked=!!p.featured;$("published").checked=!!p.published;
 $("formHeading").textContent="✏️ Hariri habari";$("saveBtn").textContent="Save changes →";$("postForm").scrollIntoView({behavior:"smooth"});
}
async function removePost(id){
 if(!confirm("Una uhakika unataka kufuta makala hii?"))return;
 try{await deleteDoc(doc(db,"posts",id));loadPosts();}catch(e){alert("Delete failed: "+e.message);}
}
$("postForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!currentUser||currentUser.uid!==ADMIN_UID)return;
 $("saveBtn").disabled=true;say("postMessage","Inahifadhi...");
 try{
  const imageUrl=$("imageUrl").value.trim();
  if(imageUrl){
   const parsedImageUrl=new URL(imageUrl);
   if(!["http:","https:"].includes(parsedImageUrl.protocol)) throw new Error("Tumia image URL inayoanza na https:// au http://.");
  }
  const data={title:$("title").value.trim(),excerpt:$("excerpt").value.trim(),category:$("category").value,author:$("author").value.trim(),content:$("content").value.trim(),imageUrl,imagePath:"",featured:$("featured").checked,published:$("published").checked,updatedAt:serverTimestamp()};
  if(!data.title||!data.excerpt||!data.content)throw new Error("Jaza sehemu zote zenye alama ya *.");
  if($("postId").value){await updateDoc(doc(db,"posts",$("postId").value),data);}
  else{data.createdAt=serverTimestamp();await addDoc(collection(db,"posts"),data);}
  resetForm();say("postMessage","Makala imehifadhiwa kikamilifu.");await loadPosts();
 }catch(err){console.error(err);say("postMessage","Hitilafu: "+err.message);}
 finally{$("saveBtn").disabled=false;}
});
