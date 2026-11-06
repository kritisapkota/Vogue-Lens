const CFG = window.VOGUE_LENS_CONFIG || {};
const API = CFG.API_BASE_URL || "http://localhost:8080/api";
const state = { token: localStorage.getItem("vl_token"), user: JSON.parse(localStorage.getItem("vl_user") || "null"), authMode: "login", currentLookId: null, collections: [], visualAssets: [], discovery: { page: 0, size: 24, last: true, loading: false, total: 0 } };
const $ = id => document.getElementById(id);

async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(`${API}${path}`, { ...options, headers });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function safeHttpUrl(value) { try { const url = new URL(value); return ["http:", "https:"].includes(url.protocol) ? url.href : ""; } catch { return ""; } }
function pinterestUrl(look) { return `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(`${look.title} ${look.style} outfit`)}`; }
function card(look) {
  const imageUrl = safeHttpUrl(look.thumbnailUrl || look.imageUrl);
  return `<article class="look-card" data-look-id="${look.id}">
    <button class="save-btn" data-save="${look.id}" title="Save look">♡</button>
    <span class="score">${Math.round(look.trendScore)} TREND</span>
    <img src="${imageUrl}" alt="${escapeHtml(look.title)}" loading="lazy" />
    <div class="look-card-body"><h3>${escapeHtml(look.title)}</h3><div class="meta"><span>${escapeHtml(look.style)}</span><span>•</span><span>${escapeHtml(look.occasion)}</span><span>•</span><span>${escapeHtml(look.season)}</span></div><a class="outbound-link" href="${pinterestUrl(look)}" target="_blank" rel="noopener noreferrer">Pinterest ideas ↗</a><button class="text-btn" data-recreate="${look.id}">Recreate from my wardrobe</button></div>
  </article>`;
}
function escapeHtml(v="") { return v.replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c])); }
function renderLooks(id, looks, append = false) { const root = $(id); if (append) root.insertAdjacentHTML("beforeend", looks.map(card).join("")); else root.innerHTML = looks.length ? looks.map(card).join("") : `<div class="empty-state"><p>No looks match these filters yet.</p></div>`; bindLookCards(root); }
function bindLookCards(root=document) {
  root.querySelectorAll(".look-card:not([data-bound])").forEach(el => { el.dataset.bound = "true"; el.addEventListener("click", e => { if (!e.target.closest("[data-save], [data-recreate], .outbound-link")) openLook(el.dataset.lookId); }); });
  root.querySelectorAll("[data-save]").forEach(btn => btn.addEventListener("click", async e => { e.stopPropagation(); await saveLook(btn.dataset.save); }));
  root.querySelectorAll("[data-recreate]").forEach(btn=>btn.addEventListener("click",async e=>{e.stopPropagation();try{const d=await api(`/inspiration/${btn.dataset.recreate}/recreate`,{method:"POST",body:"{}"});if(d.status==="created"){toast(`Outfit created with ${d.matchedItems} wardrobe items`);await loadStudio();}else toast(d.message);}catch(x){toast(x.message);}}));
}

async function loadHome() {
  const [featured, editors] = await Promise.all([api("/looks/featured"), api("/looks/editors-picks")]);
  renderLooks("featuredGrid", featured);
  renderLooks("lookbookGrid", editors);
  await discover(true);
}
function discoverParams() {
  const params = new URLSearchParams();
  const map = { q:"searchInput", category:"categoryFilter", style:"styleFilter", color:"colorFilter", occasion:"occasionFilter", season:"seasonFilter" };
  Object.entries(map).forEach(([key,id]) => { const v=$(id).value.trim(); if(v) params.set(key,v); });
  return params;
}
async function discover(reset = true) {
  if (state.discovery.loading) return;
  if (reset) { state.discovery.page = 0; state.discovery.last = false; $("discoverGrid").innerHTML = ""; }
  if (state.discovery.last) return;
  state.discovery.loading = true;
  $("loadMoreBtn").disabled = true;
  try {
    const params = discoverParams();
    params.set("page", state.discovery.page);
    params.set("size", state.discovery.size);
    const result = await api(`/looks?${params}`);
    renderLooks("discoverGrid", result.content || [], !reset);
    state.discovery.page += 1;
    state.discovery.last = Boolean(result.last);
    state.discovery.total = result.totalElements || 0;
    $("discoverStatus").textContent = state.discovery.total ? `Showing ${Math.min(state.discovery.page * state.discovery.size, state.discovery.total)} of ${state.discovery.total} looks` : "No looks match these filters yet.";
    $("loadMoreBtn").classList.toggle("hidden", state.discovery.last || !result.content?.length);
  } finally {
    state.discovery.loading = false;
    $("loadMoreBtn").disabled = false;
  }
}

async function openLook(id) {
  const look = await api(`/looks/${id}`); state.currentLookId = look.id;
  const similar = await api(`/looks/${id}/similar`);
  const colors = look.colors.map(c=>`<span class="chip">${c}</span>`).join("");
  const attribution = look.sourceUrl ? `<p class="attribution">Source: <a href="${safeHttpUrl(look.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(look.sourceName || "View original")}</a>${look.creatorName ? ` · ${escapeHtml(look.creatorName)}` : ""}${look.licenseUrl ? ` · <a href="${safeHttpUrl(look.licenseUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(look.licenseName || "License")}</a>` : ""}</p>` : "";
  $("lookModalContent").innerHTML = `<div class="look-detail"><img src="${safeHttpUrl(look.imageUrl)}" alt="${escapeHtml(look.title)}"><div class="look-detail-info"><p class="eyebrow">${escapeHtml(look.category)} · ${escapeHtml(look.style)}</p><h2>${escapeHtml(look.title)}</h2><p>${escapeHtml(look.description || "")}</p><div class="chips">${colors}<span class="chip">${escapeHtml(look.occasion)}</span><span class="chip">${escapeHtml(look.season)}</span>${look.tags.map(t=>`<span class="chip">#${escapeHtml(t)}</span>`).join("")}</div>${attribution}<div class="detail-actions"><button class="primary-btn" id="detailSaveBtn">Save Look</button><a class="ghost-btn outbound-link" href="${pinterestUrl(look)}" target="_blank" rel="noopener noreferrer">Pinterest ideas ↗</a></div><div id="collectionAddArea"></div></div></div><div class="similar-grid"><h3>Similar Looks</h3><div id="similarLooks" class="look-grid small"></div></div>`;
  renderLooks("similarLooks", similar);
  $("detailSaveBtn").onclick = () => saveLook(look.id);
  await renderCollectionPicker();
  showModal("lookModal");
}
async function saveLook(id) {
  if (!state.token) return showAuth();
  try { await api(`/looks/${id}/save`, {method:"POST"}); toast("Look saved"); await loadProfile(); }
  catch(e){ toast(e.message); }
}
async function renderCollectionPicker() {
  if (!state.token) { $("collectionAddArea").innerHTML = `<p class="meta">Log in to add this look to a collection.</p>`; return; }
  state.collections = await api("/collections");
  if (!state.collections.length) { $("collectionAddArea").innerHTML = `<button class="text-btn" id="quickNewCollection">+ Create your first collection</button>`; $("quickNewCollection").onclick=()=>showModal("collectionModal"); return; }
  $("collectionAddArea").innerHTML = `<select class="collection-select" id="collectionPicker"><option value="">Add to collection...</option>${state.collections.map(c=>`<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("")}</select>`;
  $("collectionPicker").onchange = async e => { if(!e.target.value)return; await api(`/collections/${e.target.value}/looks/${state.currentLookId}`,{method:"POST"}); toast("Added to collection"); await loadProfile(); e.target.value=""; };
}

function bars(rows, valueKey) {
  if (!rows?.length) return `<p class="meta">No trend data yet.</p>`;
  const max = Math.max(...rows.map(r=>Number(r[valueKey])||0),1);
  return rows.map(r=>`<div class="bar-row"><span>${escapeHtml(String(r.label))}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.max(3,(Number(r[valueKey])||0)/max*100)}%"></div></div><strong>${Math.round(Number(r[valueKey])||0)}</strong></div>`).join("");
}
async function loadTrends() {
  const d=await api("/trends/summary");
  $("styleChart").innerHTML=bars(d.popularStyles,"saves"); $("colorChart").innerHTML=bars(d.popularColors,"saves"); $("categoryChart").innerHTML=bars(d.popularCategories,"saves"); $("seasonChart").innerHTML=bars(d.seasonalTrends,"score");
  if(CFG.POWER_BI_EMBED_URL) $("powerBiFrame").src=CFG.POWER_BI_EMBED_URL;
}

function showModal(id){ $(id).classList.remove("hidden"); }
function hideModal(id){ $(id).classList.add("hidden"); }
function showAuth(mode="login"){ state.authMode=mode; updateAuthModal(); showModal("authModal"); }
function updateAuthModal(){ const reg=state.authMode==="register"; $("authTitle").textContent=reg?"Create your style profile":"Welcome back"; $("displayNameInput").classList.toggle("hidden",!reg); $("displayNameInput").required=reg; $("authModeToggle").textContent=reg?"Already have an account? Login":"New here? Create an account"; $("authError").textContent=""; }
async function handleAuth(e){ e.preventDefault(); const reg=state.authMode==="register"; const payload={email:$("emailInput").value,password:$("passwordInput").value}; if(reg)payload.displayName=$("displayNameInput").value; try{ const data=await api(`/auth/${reg?"register":"login"}`,{method:"POST",body:JSON.stringify(payload)}); state.token=data.token; state.user=data; localStorage.setItem("vl_token",data.token); localStorage.setItem("vl_user",JSON.stringify(data)); hideModal("authModal"); updateAuthUi(); await loadProfile(); await loadStudio(); toast(reg?"Account created":"Logged in"); }catch(err){$("authError").textContent=err.message;} }
function logout(){ state.token=null;state.user=null;state.collections=[];localStorage.removeItem("vl_token");localStorage.removeItem("vl_user");updateAuthUi();["wardrobeGrid","outfitGrid","moodboardGrid","recommendationGrid","savedGrid"].forEach(id=>$(id).innerHTML="");$("collectionsList").innerHTML=""; }
function updateAuthUi(){ $("authBtn").textContent=state.user?state.user.displayName:"Login"; $("signedOutProfile").classList.toggle("hidden",!!state.user); $("signedInProfile").classList.toggle("hidden",!state.user); if(state.user)$("profileName").textContent=state.user.displayName; }
async function loadProfile(){ updateAuthUi(); if(!state.token)return; try{ const [saved,collections]=await Promise.all([api("/looks/saved/mine"),api("/collections")]); renderLooks("savedGrid",saved); state.collections=collections; $("collectionsList").innerHTML=collections.length?collections.map(c=>`<div class="collection-card"><div class="collection-actions"><div><h4>${escapeHtml(c.name)}</h4><p>${escapeHtml(c.description||"")} · ${c.looks.length} looks</p></div><button class="text-btn" data-delete-collection="${c.id}">Delete</button></div></div>`).join(""):`<div class="empty-state"><p>No collections yet.</p></div>`; document.querySelectorAll("[data-delete-collection]").forEach(b=>b.onclick=async()=>{await api(`/collections/${b.dataset.deleteCollection}`,{method:"DELETE"});await loadProfile();}); }catch(e){ if(e.message.includes("403")||e.message.includes("401"))logout(); }
}
async function createCollection(e){e.preventDefault();await api("/collections",{method:"POST",body:JSON.stringify({name:$("collectionName").value,description:$("collectionDescription").value})});$("collectionForm").reset();hideModal("collectionModal");await loadProfile();if(!$("lookModal").classList.contains("hidden"))await renderCollectionPicker();toast("Collection created");}
function toast(msg){ const t=document.createElement("div");t.textContent=msg;Object.assign(t.style,{position:"fixed",bottom:"22px",left:"50%",transform:"translateX(-50%)",background:"#161616",color:"#fff",padding:"12px 18px",zIndex:99});document.body.appendChild(t);setTimeout(()=>t.remove(),1800); }

async function loadStudio(){
  if(!state.token)return;
  try{
    const [wardrobe,outfits,boards,recommendations,profile]=await Promise.all([api("/wardrobe"),api("/outfits"),api("/moodboards"),api("/recommendations"),api("/profile")]);
    $("preferredStyles").value=profile.preferences.filter(p=>p.preference_type==="STYLE").map(p=>p.preference_value).join(", ");
    $("wardrobeGrid").innerHTML=wardrobe.map(i=>`<article class="look-card"><div class="look-card-body"><h3>${escapeHtml(i.name)}</h3><p class="meta">${escapeHtml(i.category)} · ${escapeHtml(i.color||"color not set")} · ${escapeHtml(i.season||"all seasons")}</p><small>Wardrobe ID: ${i.id}</small><button class="text-btn" data-delete-item="${i.id}">Remove</button></div></article>`).join("")||"<p class='meta'>Your wardrobe is empty.</p>";
    $("outfitGrid").innerHTML=outfits.map(o=>`<article class="look-card"><div class="look-card-body"><h3>${escapeHtml(o.name)}</h3><p class="meta">${escapeHtml(o.occasion||"Any occasion")}</p><div id="outfit-items-${o.id}"></div><button class="text-btn" data-view-outfit="${o.id}">View items</button><button class="text-btn" data-delete-outfit="${o.id}">Delete outfit</button></div></article>`).join("")||"<p class='meta'>No saved outfits yet.</p>";
    $("moodboardGrid").innerHTML=boards.map(b=>`<article class="look-card"><div class="look-card-body"><h3>${escapeHtml(b.name)}</h3><p class="meta">${escapeHtml(b.description||"")}</p><div id="board-assets-${b.id}"></div><button class="text-btn" data-load-board="${b.id}">View saved references</button><button class="text-btn" data-delete-board="${b.id}">Delete board</button></div></article>`).join("")||"<p class='meta'>Create a board to collect inspiration.</p>";
    $("moodboardPicker").innerHTML='<option value="">Choose a moodboard</option>'+boards.map(b=>`<option value="${b.id}">${escapeHtml(b.name)}</option>`).join("");
    renderLooks("recommendationGrid",recommendations);
    document.querySelectorAll("[data-delete-item]").forEach(b=>b.onclick=async()=>{await api(`/wardrobe/${b.dataset.deleteItem}`,{method:"DELETE"});loadStudio();});
    document.querySelectorAll("[data-delete-outfit]").forEach(b=>b.onclick=async()=>{await api(`/outfits/${b.dataset.deleteOutfit}`,{method:"DELETE"});loadStudio();});
    document.querySelectorAll("[data-delete-board]").forEach(b=>b.onclick=async()=>{await api(`/moodboards/${b.dataset.deleteBoard}`,{method:"DELETE"});loadStudio();});
    document.querySelectorAll("[data-view-outfit]").forEach(b=>b.onclick=async()=>{const items=await api(`/outfits/${b.dataset.viewOutfit}/items`);$("outfit-items-"+b.dataset.viewOutfit).innerHTML=items.map(i=>`<p class="meta">${escapeHtml(i.name)} · ${escapeHtml(i.category)} · ${escapeHtml(i.color||"")}</p>`).join("")||"<p class='meta'>No wardrobe items attached.</p>";});
    document.querySelectorAll("[data-load-board]").forEach(b=>b.onclick=async()=>{const assets=await api(`/moodboards/${b.dataset.loadBoard}/assets`);$("board-assets-"+b.dataset.loadBoard).innerHTML=assets.map(x=>`<p><a href="${safeHttpUrl(x.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(x.title)}</a> · ${escapeHtml(x.creator||"")} · ${escapeHtml(x.license||"")}</p>`).join("")||"<p class='meta'>No saved references yet.</p>";});
    document.querySelectorAll("[data-save-asset]").forEach(b=>b.onclick=async()=>{const board=$("moodboardPicker").value,asset=state.visualAssets[Number(b.dataset.saveAsset)];if(!board){toast("Choose a moodboard first");return;}await api(`/moodboards/${board}/assets`,{method:"POST",body:JSON.stringify({title:asset.title,imageUrl:asset.imageUrl,sourceUrl:asset.sourceUrl,creator:asset.creator,license:asset.license,licenseUrl:asset.licenseUrl})});toast("Saved to moodboard");});
  }catch(e){$("wardrobeStatus").textContent=e.message;}
}
function bindStudioForms(){
  $("wardrobeForm").onsubmit=async e=>{e.preventDefault();try{await api("/wardrobe",{method:"POST",body:JSON.stringify({name:$('wardrobeName').value,category:$('wardrobeCategory').value,color:$('wardrobeColor').value,season:$('wardrobeSeason').value})});e.target.reset();await loadStudio();}catch(x){$('wardrobeStatus').textContent=x.message;}};
  $("outfitForm").onsubmit=async e=>{e.preventDefault();try{const ids=$('outfitItemIds').value.split(',').map(x=>x.trim()).filter(Boolean);await api("/outfits",{method:"POST",body:JSON.stringify({name:$('outfitName').value,occasion:$('outfitOccasion').value,itemIds:ids})});e.target.reset();await loadStudio();}catch(x){$('outfitStatus').textContent=x.message;}};
  $("moodboardForm").onsubmit=async e=>{e.preventDefault();try{await api("/moodboards",{method:"POST",body:JSON.stringify({name:$('moodboardName').value,description:$('moodboardDescription').value})});e.target.reset();await loadStudio();}catch(x){$('moodboardStatus').textContent=x.message;}};
  $("stylistForm").onsubmit=async e=>{e.preventDefault();try{const d=await api("/stylist/advice",{method:"POST",body:JSON.stringify({occasion:$('stylistOccasion').value,season:$('stylistSeason').value,color:$('stylistColor').value})});$('stylistAdvice').textContent=(d.type==="ai"?"AI stylist: ":"Style idea: ")+d.advice;}catch(x){$('stylistAdvice').textContent=x.message;}};
  $("preferencesForm").onsubmit=async e=>{e.preventDefault();try{const styles=$("preferredStyles").value.split(",").map(s=>s.trim()).filter(Boolean);await api("/profile/preferences",{method:"PUT",body:JSON.stringify({STYLE:styles})});$("preferencesStatus").textContent="Style preferences saved.";await loadStudio();}catch(x){$("preferencesStatus").textContent=x.message;}};
}

document.addEventListener("DOMContentLoaded", async()=>{
  const visualForm = $("visualSearchForm");
  if (visualForm) visualForm.onsubmit = async e => {
    e.preventDefault(); const q = $("visualSearchInput").value.trim(); const status = $("visualSearchStatus"); const grid = $("visualAssetGrid");
    status.textContent = "Searching Openverse…"; grid.innerHTML = "";
    try { const assets = await api(`/visual-assets/search?q=${encodeURIComponent(q)}`);
      status.textContent = `${assets.length} images found. Open each source and verify its licence before reuse.`; state.visualAssets=assets;
      grid.innerHTML = assets.map((a,i) => `<article class="look-card"><a href="${safeHttpUrl(a.sourceUrl)}" target="_blank" rel="noopener noreferrer"><img loading="lazy" src="${safeHttpUrl(a.thumbnailUrl)}" alt="${escapeHtml(a.title)}"></a><div class="look-card-body"><h3>${escapeHtml(a.title)}</h3><p class="attribution">${escapeHtml(a.attribution)}${a.licenseUrl ? ` · <a href="${safeHttpUrl(a.licenseUrl)}" target="_blank" rel="noopener noreferrer">Licence details</a>` : ""}</p><a class="outbound-link" href="${safeHttpUrl(a.sourceUrl)}" target="_blank" rel="noopener noreferrer">View original source ↗</a><button class="text-btn" data-save-asset="${i}">Save to moodboard</button><button class="text-btn" data-analyze-asset="${i}">Analyze styling with AI</button><p id="image-analysis-${i}" class="meta" aria-live="polite"></p></div></article>`).join("") || "<p>No matching images.</p>";
      document.querySelectorAll("[data-save-asset]").forEach(b=>b.onclick=async()=>{const board=$("moodboardPicker").value,asset=state.visualAssets[Number(b.dataset.saveAsset)];if(!board){toast("Choose a moodboard first");return;}try{await api(`/moodboards/${board}/assets`,{method:"POST",body:JSON.stringify({title:asset.title,imageUrl:asset.imageUrl,sourceUrl:asset.sourceUrl,creator:asset.creator,license:asset.license,licenseUrl:asset.licenseUrl})});toast("Saved to moodboard");}catch(x){toast(x.message);}});
      document.querySelectorAll("[data-analyze-asset]").forEach(b=>b.onclick=async()=>{if(!$("aiImageConsent").checked){toast("Check the OpenAI disclosure before sending an image URL");return;}const asset=state.visualAssets[Number(b.dataset.analyzeAsset)],target=$("image-analysis-"+b.dataset.analyzeAsset);target.textContent="Analyzing image…";try{const d=await api("/stylist/analyze-image",{method:"POST",body:JSON.stringify({imageUrl:asset.imageUrl})});target.textContent=d.analysis;}catch(x){target.textContent=x.message;}});
    } catch (err) { status.textContent = err.message; }
  };
  updateAuthUi();
  bindStudioForms();
  $("filterBtn").onclick=()=>discover(true); $("loadMoreBtn").onclick=()=>discover(false); $("searchInput").addEventListener("keydown",e=>{if(e.key==="Enter")discover(true);});
  document.querySelectorAll(".category-strip button").forEach(b=>b.onclick=()=>{$("categoryFilter").value=b.dataset.category;location.hash="discover";discover(true);});
  $("authBtn").onclick=()=>state.user?location.hash="profile":showAuth(); $("profileLoginBtn").onclick=()=>showAuth(); $("logoutBtn").onclick=logout;
  $("authModeToggle").onclick=()=>{state.authMode=state.authMode==="login"?"register":"login";updateAuthModal();}; $("authForm").onsubmit=handleAuth;
  $("newCollectionBtn").onclick=()=>showModal("collectionModal"); $("collectionForm").onsubmit=createCollection;
  document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>hideModal(b.dataset.close)); document.querySelectorAll(".modal").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)hideModal(m.id);}));
  try{await Promise.all([loadHome(),loadTrends(),loadProfile()]);await loadStudio();}catch(e){console.error(e);toast("Backend not reachable yet");}
});
