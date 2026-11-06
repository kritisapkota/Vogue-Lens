const CFG = window.VOGUE_LENS_CONFIG || {};
const API = CFG.API_BASE_URL || "http://localhost:8080/api";
const state = {
  token: localStorage.getItem("vl_token"),
  user: JSON.parse(localStorage.getItem("vl_user") || "null"),
  authMode: "login",
  currentLookId: null,
  collections: [],
  visualAssets: [],
  discovery: { page: 0, size: 24, last: true, loading: false, total: 0 },
  catalogue: {
    mode: "illustrations", // 'illustrations' or 'openverse'
    category: "",
    subcategory: "",
    q: "",
    page: 0,
    size: 24,
    totalPages: 1,
    loading: false,
    taxonomy: []
  }
};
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

function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return value && value.startsWith("/") ? value : "";
  }
}

function pinterestUrl(look) {
  return `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(`${look.title} ${look.style} outfit`)}`;
}

function card(look) {
  const imageUrl = safeHttpUrl(look.thumbnailUrl || look.imageUrl);
  return `<article class="look-card" data-look-id="${look.id}">
    <button class="save-btn" data-save="${look.id}" title="Save look">♡</button>
    <span class="score">${Math.round(look.trendScore)} TREND</span>
    <img src="${imageUrl}" alt="${escapeHtml(look.title)}" loading="lazy" />
    <div class="look-card-body">
      <h3>${escapeHtml(look.title)}</h3>
      <div class="meta">
        <span>${escapeHtml(look.style)}</span><span>•</span>
        <span>${escapeHtml(look.occasion)}</span><span>•</span>
        <span>${escapeHtml(look.season)}</span>
      </div>
      <a class="outbound-link" href="${pinterestUrl(look)}" target="_blank" rel="noopener noreferrer">Pinterest ideas ↗</a>
      <button class="text-btn" data-recreate="${look.id}">Recreate from my wardrobe</button>
    </div>
  </article>`;
}

function escapeHtml(v = "") {
  return String(v).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
}

function renderLooks(id, looks, append = false) {
  const root = $(id);
  if (!root) return;
  if (append) root.insertAdjacentHTML("beforeend", looks.map(card).join(""));
  else root.innerHTML = looks.length ? looks.map(card).join("") : `<div class="empty-state"><p>No looks match these filters yet.</p></div>`;
  bindLookCards(root);
}

function bindLookCards(root = document) {
  root.querySelectorAll(".look-card:not([data-bound])").forEach(el => {
    el.dataset.bound = "true";
    el.addEventListener("click", e => {
      if (!e.target.closest("[data-save], [data-recreate], .outbound-link")) openLook(el.dataset.lookId);
    });
  });
  root.querySelectorAll("[data-save]").forEach(btn => btn.addEventListener("click", async e => {
    e.stopPropagation();
    await saveLook(btn.dataset.save);
  }));
  root.querySelectorAll("[data-recreate]").forEach(btn => btn.addEventListener("click", async e => {
    e.stopPropagation();
    try {
      const d = await api(`/inspiration/${btn.dataset.recreate}/recreate`, { method: "POST", body: "{}" });
      if (d.status === "created") {
        toast(`Outfit created with ${d.matchedItems} wardrobe items`);
        await loadStudio();
      } else toast(d.message);
    } catch (x) {
      toast(x.message);
    }
  }));
}

async function loadHome() {
  const [featured, editors] = await Promise.all([api("/looks/featured"), api("/looks/editors-picks")]);
  renderLooks("featuredGrid", featured);
  renderLooks("lookbookGrid", editors);
  await discover(true);
}

function discoverParams() {
  const params = new URLSearchParams();
  const map = { q: "searchInput", category: "categoryFilter", style: "styleFilter", color: "colorFilter", occasion: "occasionFilter", season: "seasonFilter" };
  Object.entries(map).forEach(([key, id]) => {
    const el = $(id);
    if (el) {
      const v = el.value.trim();
      if (v) params.set(key, v);
    }
  });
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
  const look = await api(`/looks/${id}`);
  state.currentLookId = look.id;
  const similar = await api(`/looks/${id}/similar`);
  const colors = (look.colors || []).map(c => `<span class="chip">${escapeHtml(c)}</span>`).join("");
  const attribution = look.sourceUrl ? `<p class="attribution">Source: <a href="${safeHttpUrl(look.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(look.sourceName || "View original")}</a>${look.creatorName ? ` · ${escapeHtml(look.creatorName)}` : ""}${look.licenseUrl ? ` · <a href="${safeHttpUrl(look.licenseUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(look.licenseName || "License")}</a>` : ""}</p>` : "";
  $("lookModalContent").innerHTML = `<div class="look-detail"><img src="${safeHttpUrl(look.imageUrl)}" alt="${escapeHtml(look.title)}"><div class="look-detail-info"><p class="eyebrow">${escapeHtml(look.category)} · ${escapeHtml(look.style)}</p><h2>${escapeHtml(look.title)}</h2><p>${escapeHtml(look.description || "")}</p><div class="chips">${colors}<span class="chip">${escapeHtml(look.occasion)}</span><span class="chip">${escapeHtml(look.season)}</span>${(look.tags || []).map(t => `<span class="chip">#${escapeHtml(t)}</span>`).join("")}</div>${attribution}<div class="detail-actions"><button class="primary-btn" id="detailSaveBtn">Save Look</button><a class="ghost-btn outbound-link" href="${pinterestUrl(look)}" target="_blank" rel="noopener noreferrer">Pinterest ideas ↗</a></div><div id="collectionAddArea"></div></div></div><div class="similar-grid"><h3>Similar Looks</h3><div id="similarLooks" class="look-grid small"></div></div>`;
  renderLooks("similarLooks", similar);
  $("detailSaveBtn").onclick = () => saveLook(look.id);
  await renderCollectionPicker();
  showModal("lookModal");
}

async function saveLook(id) {
  if (!state.token) return showAuth();
  try {
    await api(`/looks/${id}/save`, { method: "POST" });
    toast("Look saved");
    await loadProfile();
  } catch (e) {
    toast(e.message);
  }
}

async function renderCollectionPicker() {
  if (!state.token) {
    $("collectionAddArea").innerHTML = `<p class="meta">Log in to add this look to a collection.</p>`;
    return;
  }
  state.collections = await api("/collections");
  if (!state.collections.length) {
    $("collectionAddArea").innerHTML = `<button class="text-btn" id="quickNewCollection">+ Create your first collection</button>`;
    $("quickNewCollection").onclick = () => showModal("collectionModal");
    return;
  }
  $("collectionAddArea").innerHTML = `<select class="collection-select" id="collectionPicker"><option value="">Add to collection...</option>${state.collections.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("")}</select>`;
  $("collectionPicker").onchange = async e => {
    if (!e.target.value) return;
    await api(`/collections/${e.target.value}/looks/${state.currentLookId}`, { method: "POST" });
    toast("Added to collection");
    await loadProfile();
    e.target.value = "";
  };
}

function bars(rows, valueKey) {
  if (!rows?.length) return `<p class="meta">No trend data yet.</p>`;
  const max = Math.max(...rows.map(r => Number(r[valueKey]) || 0), 1);
  return rows.map(r => `<div class="bar-row"><span>${escapeHtml(String(r.label))}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.max(3, (Number(r[valueKey]) || 0) / max * 100)}%"></div></div><strong>${Math.round(Number(r[valueKey]) || 0)}</strong></div>`).join("");
}

async function loadTrends() {
  const d = await api("/trends/summary");
  $("styleChart").innerHTML = bars(d.popularStyles, "saves");
  $("colorChart").innerHTML = bars(d.popularColors, "saves");
  $("categoryChart").innerHTML = bars(d.popularCategories, "saves");
  $("seasonChart").innerHTML = bars(d.seasonalTrends, "score");
  if (CFG.POWER_BI_EMBED_URL) $("powerBiFrame").src = CFG.POWER_BI_EMBED_URL;
}

function showModal(id) { $(id).classList.remove("hidden"); }
function hideModal(id) { $(id).classList.add("hidden"); }

function showAuth(mode = "login") {
  state.authMode = mode;
  updateAuthModal();
  showModal("authModal");
}

function updateAuthModal() {
  const reg = state.authMode === "register";
  $("authTitle").textContent = reg ? "Create your style profile" : "Welcome back";
  $("displayNameInput").classList.toggle("hidden", !reg);
  $("displayNameInput").required = reg;
  $("authModeToggle").textContent = reg ? "Already have an account? Login" : "New here? Create an account";
  $("authError").textContent = "";
}

async function handleAuth(e) {
  e.preventDefault();
  const reg = state.authMode === "register";
  const payload = { email: $("emailInput").value, password: $("passwordInput").value };
  if (reg) payload.displayName = $("displayNameInput").value;
  try {
    const data = await api(`/auth/${reg ? "register" : "login"}`, { method: "POST", body: JSON.stringify(payload) });
    state.token = data.token;
    state.user = data;
    localStorage.setItem("vl_token", data.token);
    localStorage.setItem("vl_user", JSON.stringify(data));
    hideModal("authModal");
    updateAuthUi();
    await loadProfile();
    await loadStudio();
    toast(reg ? "Account created" : "Logged in");
  } catch (err) {
    $("authError").textContent = err.message;
  }
}

function logout() {
  state.token = null;
  state.user = null;
  state.collections = [];
  localStorage.removeItem("vl_token");
  localStorage.removeItem("vl_user");
  updateAuthUi();
  ["wardrobeGrid", "outfitGrid", "moodboardGrid", "recommendationGrid", "savedGrid"].forEach(id => {
    const el = $(id);
    if (el) el.innerHTML = "";
  });
  $("collectionsList").innerHTML = "";
}

function updateAuthUi() {
  $("authBtn").textContent = state.user ? state.user.displayName : "Login";
  $("signedOutProfile").classList.toggle("hidden", !!state.user);
  $("signedInProfile").classList.toggle("hidden", !state.user);
  if (state.user) $("profileName").textContent = state.user.displayName;
}

async function loadProfile() {
  updateAuthUi();
  if (!state.token) return;
  try {
    const [saved, collections] = await Promise.all([api("/looks/saved/mine"), api("/collections")]);
    renderLooks("savedGrid", saved);
    state.collections = collections;
    $("collectionsList").innerHTML = collections.length ? collections.map(c => `<div class="collection-card"><div class="collection-actions"><div><h4>${escapeHtml(c.name)}</h4><p>${escapeHtml(c.description || "")} · ${c.looks.length} looks</p></div><button class="text-btn" data-delete-collection="${c.id}">Delete</button></div></div>`).join("") : `<div class="empty-state"><p>No collections yet.</p></div>`;
    document.querySelectorAll("[data-delete-collection]").forEach(b => b.onclick = async () => {
      await api(`/collections/${b.dataset.deleteCollection}`, { method: "DELETE" });
      await loadProfile();
    });
  } catch (e) {
    if (e.message.includes("403") || e.message.includes("401")) logout();
  }
}

async function createCollection(e) {
  e.preventDefault();
  await api("/collections", { method: "POST", body: JSON.stringify({ name: $("collectionName").value, description: $("collectionDescription").value }) });
  $("collectionForm").reset();
  hideModal("collectionModal");
  await loadProfile();
  if (!$("lookModal").classList.contains("hidden")) await renderCollectionPicker();
  toast("Collection created");
}

function toast(msg) {
  const t = document.createElement("div");
  t.textContent = msg;
  Object.assign(t.style, { position: "fixed", bottom: "22px", left: "50%", transform: "translateX(-50%)", background: "#161616", color: "#fff", padding: "12px 18px", zIndex: 99 });
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 1800);
}

async function loadStudio() {
  if (!state.token) return;
  try {
    const [wardrobe, outfits, boards, recommendations, profile] = await Promise.all([api("/wardrobe"), api("/outfits"), api("/moodboards"), api("/recommendations"), api("/profile")]);
    $("preferredStyles").value = profile.preferences.filter(p => p.preference_type === "STYLE").map(p => p.preference_value).join(", ");
    $("wardrobeGrid").innerHTML = wardrobe.map(i => `<article class="look-card"><div class="look-card-body"><h3>${escapeHtml(i.name)}</h3><p class="meta">${escapeHtml(i.category)} · ${escapeHtml(i.color || "color not set")} · ${escapeHtml(i.season || "all seasons")}</p><small>Wardrobe ID: ${i.id}</small><button class="text-btn" data-delete-item="${i.id}">Remove</button></div></article>`).join("") || "<p class='meta'>Your wardrobe is empty.</p>";
    $("outfitGrid").innerHTML = outfits.map(o => `<article class="look-card"><div class="look-card-body"><h3>${escapeHtml(o.name)}</h3><p class="meta">${escapeHtml(o.occasion || "Any occasion")}</p><div id="outfit-items-${o.id}"></div><button class="text-btn" data-view-outfit="${o.id}">View items</button><button class="text-btn" data-delete-outfit="${o.id}">Delete outfit</button></div></article>`).join("") || "<p class='meta'>No saved outfits yet.</p>";
    $("moodboardGrid").innerHTML = boards.map(b => `<article class="look-card"><div class="look-card-body"><h3>${escapeHtml(b.name)}</h3><p class="meta">${escapeHtml(b.description || "")}</p><div id="board-assets-${b.id}"></div><button class="text-btn" data-load-board="${b.id}">View saved references</button><button class="text-btn" data-delete-board="${b.id}">Delete board</button></div></article>`).join("") || "<p class='meta'>Create a board to collect inspiration.</p>";
    $("moodboardPicker").innerHTML = '<option value="">Choose a moodboard</option>' + boards.map(b => `<option value="${b.id}">${escapeHtml(b.name)}</option>`).join("");
    renderLooks("recommendationGrid", recommendations);
    document.querySelectorAll("[data-delete-item]").forEach(b => b.onclick = async () => { await api(`/wardrobe/${b.dataset.deleteItem}`, { method: "DELETE" }); loadStudio(); });
    document.querySelectorAll("[data-delete-outfit]").forEach(b => b.onclick = async () => { await api(`/outfits/${b.dataset.deleteOutfit}`, { method: "DELETE" }); loadStudio(); });
    document.querySelectorAll("[data-delete-board]").forEach(b => b.onclick = async () => { await api(`/moodboards/${b.dataset.deleteBoard}`, { method: "DELETE" }); loadStudio(); });
    document.querySelectorAll("[data-view-outfit]").forEach(b => b.onclick = async () => { const items = await api(`/outfits/${b.dataset.viewOutfit}/items`); $("outfit-items-" + b.dataset.viewOutfit).innerHTML = items.map(i => `<p class="meta">${escapeHtml(i.name)} · ${escapeHtml(i.category)} · ${escapeHtml(i.color || "")}</p>`).join("") || "<p class='meta'>No wardrobe items attached.</p>"; });
    document.querySelectorAll("[data-load-board]").forEach(b => b.onclick = async () => { const assets = await api(`/moodboards/${b.dataset.loadBoard}/assets`); $("board-assets-" + b.dataset.loadBoard).innerHTML = assets.map(x => `<p><a href="${safeHttpUrl(x.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(x.title)}</a> · ${escapeHtml(x.creator || "")} · ${escapeHtml(x.license || "")}</p>`).join("") || "<p class='meta'>No saved references yet.</p>"; });
  } catch (e) {
    if ($("wardrobeStatus")) $("wardrobeStatus").textContent = e.message;
  }
}

function bindStudioForms() {
  $("wardrobeForm").onsubmit = async e => {
    e.preventDefault();
    try {
      await api("/wardrobe", { method: "POST", body: JSON.stringify({ name: $('wardrobeName').value, category: $('wardrobeCategory').value, color: $('wardrobeColor').value, season: $('wardrobeSeason').value }) });
      e.target.reset();
      await loadStudio();
    } catch (x) {
      $('wardrobeStatus').textContent = x.message;
    }
  };
  $("outfitForm").onsubmit = async e => {
    e.preventDefault();
    try {
      const ids = $('outfitItemIds').value.split(',').map(x => x.trim()).filter(Boolean);
      await api("/outfits", { method: "POST", body: JSON.stringify({ name: $('outfitName').value, occasion: $('outfitOccasion').value, itemIds: ids }) });
      e.target.reset();
      await loadStudio();
    } catch (x) {
      $('outfitStatus').textContent = x.message;
    }
  };
  $("moodboardForm").onsubmit = async e => {
    e.preventDefault();
    try {
      await api("/moodboards", { method: "POST", body: JSON.stringify({ name: $('moodboardName').value, description: $('moodboardDescription').value }) });
      e.target.reset();
      await loadStudio();
    } catch (x) {
      $('moodboardStatus').textContent = x.message;
    }
  };
  $("stylistForm").onsubmit = async e => {
    e.preventDefault();
    try {
      const d = await api("/stylist/advice", { method: "POST", body: JSON.stringify({ occasion: $('stylistOccasion').value, season: $('stylistSeason').value, color: $('stylistColor').value }) });
      $('stylistAdvice').textContent = (d.type === "ai" ? "AI stylist: " : "Style idea: ") + d.advice;
    } catch (x) {
      $('stylistAdvice').textContent = x.message;
    }
  };
  $("preferencesForm").onsubmit = async e => {
    e.preventDefault();
    try {
      const styles = $("preferredStyles").value.split(",").map(s => s.trim()).filter(Boolean);
      await api("/profile/preferences", { method: "PUT", body: JSON.stringify({ STYLE: styles }) });
      $("preferencesStatus").textContent = "Style preferences saved.";
      await loadStudio();
    } catch (x) {
      $("preferencesStatus").textContent = x.message;
    }
  };
}

// ==============================================================================
// VISUAL CATALOGUE EXPLORER (PHASE 1)
// ==============================================================================

async function loadCatalogueTaxonomy() {
  try {
    const list = await api("/visual-assets/categories");
    state.catalogue.taxonomy = list || [];
    renderCatalogueSubcategories();
  } catch (err) {
    console.warn("Failed to load categories taxonomy:", err);
  }
}

function renderCatalogueSubcategories() {
  const select = $("catalogueSubcategoryFilter");
  if (!select) return;
  const currentCat = state.catalogue.category;
  if (!currentCat) {
    select.innerHTML = '<option value="">All Subcategories</option>';
    select.disabled = true;
    return;
  }
  const match = state.catalogue.taxonomy.find(t => t.category.toLowerCase() === currentCat.toLowerCase());
  const subs = match ? match.subcategories : [];
  select.innerHTML = '<option value="">All Subcategories</option>' +
    subs.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");
  select.disabled = false;
}

async function loadVisualCatalogue(resetPage = true) {
  if (state.catalogue.loading) return;
  if (resetPage) state.catalogue.page = 0;
  state.catalogue.loading = true;

  const status = $("visualCatalogueStatus");
  const grid = $("visualAssetGrid");
  const isIllustrations = state.catalogue.mode === "illustrations";

  if (status) status.textContent = isIllustrations ? "Loading curated illustrations…" : "Searching Openverse references…";
  
  try {
    if (isIllustrations) {
      const params = new URLSearchParams();
      if (state.catalogue.category) params.set("category", state.catalogue.category);
      if (state.catalogue.subcategory) params.set("subcategory", state.catalogue.subcategory);
      if (state.catalogue.q) params.set("q", state.catalogue.q);
      params.set("assetType", "CURATED_ILLUSTRATION");
      params.set("page", state.catalogue.page);
      params.set("size", state.catalogue.size);

      const res = await api(`/visual-assets?${params}`);
      const items = res.content || [];
      state.catalogue.totalPages = res.totalPages || 1;
      state.visualAssets = items;

      renderVisualAssets(items, true);
      if (status) {
        status.textContent = `Showing ${items.length} of ${res.totalElements || items.length} curated garment illustrations.`;
      }
    } else {
      const q = state.catalogue.q || (state.catalogue.category ? state.catalogue.category + " fashion outfit" : "minimalist fashion editorial");
      const page = state.catalogue.page + 1;
      const assets = await api(`/visual-assets/search?q=${encodeURIComponent(q)}&page=${page}`);
      state.visualAssets = assets || [];
      state.catalogue.totalPages = 5;

      renderVisualAssets(assets, false);
      if (status) {
        status.textContent = `${assets.length} openly licensed references found on Openverse. Open each source to verify details.`;
      }
    }
  } catch (err) {
    if (status) status.textContent = err.message || "Failed to load visual catalogue.";
    if (grid) grid.innerHTML = `<div class="empty-state"><p>${escapeHtml(err.message || "Unable to reach visual catalogue service.")}</p></div>`;
  } finally {
    state.catalogue.loading = false;
    updateCataloguePagination();
  }
}

function renderVisualAssets(items, isIllustrations) {
  const grid = $("visualAssetGrid");
  if (!grid) return;
  if (!items || !items.length) {
    grid.innerHTML = `<div class="empty-state"><p>No visual assets match your criteria. Try another category or search term.</p></div>`;
    return;
  }

  if (isIllustrations) {
    grid.innerHTML = items.map((a, i) => `
      <article class="asset-card" data-asset-index="${i}">
        <span class="asset-tag-badge">${escapeHtml(a.category || "Garment")}</span>
        <span class="asset-source-badge">Curated SVG</span>
        <div class="asset-preview-wrap">
          <img src="${safeHttpUrl(a.imageUrl)}" alt="${escapeHtml(a.title)}" loading="lazy" />
        </div>
        <div class="asset-card-body">
          <h3>${escapeHtml(a.title)}</h3>
          <p class="meta"><span>${escapeHtml(a.subcategory || a.category)}</span> · <span>${escapeHtml(a.representationType || "Garment")}</span></p>
          <div class="asset-tags-strip">
            ${(a.tags || []).slice(0, 3).map(t => `<span class="asset-chip">#${escapeHtml(t)}</span>`).join("")}
          </div>
          <div class="asset-actions">
            <button class="text-btn inspect-btn" data-inspect-asset="${i}">View Details</button>
            <button class="text-btn" data-save-asset="${i}">Save Reference</button>
          </div>
        </div>
      </article>
    `).join("");
  } else {
    grid.innerHTML = items.map((a, i) => `
      <article class="asset-card" data-asset-index="${i}">
        <span class="asset-tag-badge">${escapeHtml(a.license || "CC License")}</span>
        <span class="asset-source-badge">Openverse</span>
        <div class="asset-preview-wrap asset-photo-wrap">
          <img src="${safeHttpUrl(a.thumbnailUrl || a.imageUrl)}" alt="${escapeHtml(a.title)}" loading="lazy" />
        </div>
        <div class="asset-card-body">
          <h3>${escapeHtml(a.title)}</h3>
          <p class="attribution">${escapeHtml(a.attribution || a.title)}${a.licenseUrl ? ` · <a href="${safeHttpUrl(a.licenseUrl)}" target="_blank" rel="noopener noreferrer">Licence details</a>` : ""}</p>
          <a class="outbound-link" href="${safeHttpUrl(a.sourceUrl)}" target="_blank" rel="noopener noreferrer">View original source ↗</a>
          <div class="asset-actions">
            <button class="text-btn inspect-btn" data-inspect-asset="${i}">View Details</button>
            <button class="text-btn" data-save-asset="${i}">Save to Moodboard</button>
            <button class="text-btn" data-analyze-asset="${i}">Analyze with AI</button>
          </div>
          <p id="image-analysis-${i}" class="meta" aria-live="polite"></p>
        </div>
      </article>
    `).join("");
  }

  bindVisualAssetCardActions();
}

function bindVisualAssetCardActions() {
  document.querySelectorAll("[data-inspect-asset]").forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const idx = Number(btn.dataset.inspectAsset);
      const asset = state.visualAssets[idx];
      if (asset) openVisualAssetModal(asset);
    };
  });

  document.querySelectorAll("[data-save-asset]").forEach(btn => {
    btn.onclick = async (e) => {
      e.stopPropagation();
      const board = $("moodboardPicker") ? $("moodboardPicker").value : "";
      const idx = Number(btn.dataset.saveAsset);
      const asset = state.visualAssets[idx];
      if (!asset) return;
      if (!board) {
        toast("Select a moodboard in the Moodboards section first");
        return;
      }
      try {
        await api(`/moodboards/${board}/assets`, {
          method: "POST",
          body: JSON.stringify({
            title: asset.title,
            imageUrl: asset.imageUrl,
            sourceUrl: asset.sourceUrl,
            creator: asset.creatorName || asset.creator || "Vogue Lens Studio",
            license: asset.licenseName || asset.license || "CC0",
            licenseUrl: asset.licenseUrl || ""
          })
        });
        toast("Saved to moodboard");
      } catch (err) {
        toast(err.message);
      }
    };
  });

  document.querySelectorAll("[data-analyze-asset]").forEach(btn => {
    btn.onclick = async (e) => {
      e.stopPropagation();
      if (!$("aiImageConsent").checked) {
        toast("Check the OpenAI disclosure before sending an image URL");
        return;
      }
      const idx = Number(btn.dataset.analyzeAsset);
      const asset = state.visualAssets[idx];
      const target = $("image-analysis-" + idx);
      if (target) target.textContent = "Analyzing image…";
      try {
        const d = await api("/stylist/analyze-image", {
          method: "POST",
          body: JSON.stringify({ imageUrl: asset.imageUrl })
        });
        if (target) target.textContent = d.analysis;
      } catch (err) {
        if (target) target.textContent = err.message;
      }
    };
  });
}

function updateCataloguePagination() {
  const prevBtn = $("catPrevPageBtn");
  const nextBtn = $("catNextPageBtn");
  const indicator = $("catPageIndicator");

  if (prevBtn) prevBtn.disabled = state.catalogue.page <= 0;
  if (nextBtn) nextBtn.disabled = state.catalogue.page >= (state.catalogue.totalPages - 1);
  if (indicator) indicator.textContent = `Page ${state.catalogue.page + 1} of ${Math.max(1, state.catalogue.totalPages)}`;
}

function openVisualAssetModal(asset) {
  const content = $("visualAssetModalContent");
  if (!content) return;
  const isSvg = asset.imageUrl && asset.imageUrl.endsWith(".svg");
  const creator = asset.creatorName || asset.creator || "Vogue Lens Studio";
  const license = asset.licenseName || asset.license || "Creative Commons CC0";
  const sourceUrl = safeHttpUrl(asset.sourceUrl);
  const licenseUrl = safeHttpUrl(asset.licenseUrl);

  content.innerHTML = `
    <div class="asset-modal-layout">
      <div class="asset-modal-media ${isSvg ? '' : 'photo-media'}">
        <img src="${safeHttpUrl(asset.imageUrl)}" alt="${escapeHtml(asset.title)}" />
      </div>
      <div class="asset-modal-info">
        <p class="eyebrow">${escapeHtml(asset.assetType || "CURATED_ILLUSTRATION")} · ${escapeHtml(asset.representationType || "GARMENT")}</p>
        <h2>${escapeHtml(asset.title)}</h2>
        <p class="meta">${escapeHtml(asset.category || "General")} ${asset.subcategory ? '· ' + escapeHtml(asset.subcategory) : ''}</p>
        
        <dl class="asset-meta-table">
          <dt>Asset Source</dt>
          <dd>${sourceUrl ? `<a href="${sourceUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(asset.sourceName || "Original Source")} ↗</a>` : escapeHtml(asset.sourceName || "Vogue Lens Curated")}</dd>
          
          <dt>Creator</dt>
          <dd>${asset.creatorUrl ? `<a href="${safeHttpUrl(asset.creatorUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(creator)}</a>` : escapeHtml(creator)}</dd>
          
          <dt>Licence</dt>
          <dd>${licenseUrl ? `<a href="${licenseUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(license)} ↗</a>` : escapeHtml(license)}</dd>
          
          <dt>Attribution</dt>
          <dd>${escapeHtml(asset.attribution || "Vogue Lens Curated Vector Assets (CC0)")}</dd>

          <dt>Tags</dt>
          <dd>${(asset.tags || []).map(t => `<span class="chip">#${escapeHtml(t)}</span>`).join(" ") || "None"}</dd>
        </dl>

        <p class="meta" style="font-size: 11px; margin-top: 10px;">
          Note: Licence terms are provided by the asset registry or Openverse API. Vogue Lens does not certify legal validity. Verify source terms before reproduction.
        </p>

        <div class="asset-modal-actions">
          ${sourceUrl ? `<a class="primary-btn compact outbound-link" href="${sourceUrl}" target="_blank" rel="noopener noreferrer" style="color: #fff; margin-top:0;">Open Original Source ↗</a>` : ''}
          <button class="ghost-btn compact" data-close="visualAssetModal">Close</button>
        </div>
      </div>
    </div>
  `;

  content.querySelectorAll("[data-close]").forEach(b => b.onclick = () => hideModal("visualAssetModal"));
  showModal("visualAssetModal");
}

function bindCatalogueEvents() {
  // Mode switch tabs
  const tabIll = $("catTabIllustrations");
  const tabOv = $("catTabOpenverse");
  const notice = $("catalogueNoticeText");

  if (tabIll && tabOv) {
    tabIll.onclick = () => {
      tabIll.classList.add("active");
      tabOv.classList.remove("active");
      state.catalogue.mode = "illustrations";
      if (notice) {
        notice.innerHTML = `Displaying <strong>Curated Garment Illustrations</strong> created exclusively for Vogue Lens (CC0 Public Domain). Use these vector representations for digital wardrobe building.`;
      }
      loadVisualCatalogue(true);
    };

    tabOv.onclick = () => {
      tabOv.classList.add("active");
      tabIll.classList.remove("active");
      state.catalogue.mode = "openverse";
      if (notice) {
        notice.innerHTML = `Displaying <strong>Openverse Fashion References</strong>. Third-party openly licensed photographs for style exploration. Check source and licence before reuse.`;
      }
      loadVisualCatalogue(true);
    };
  }

  // Category pills
  document.querySelectorAll("#catalogueCategoryPills .cat-pill").forEach(pill => {
    pill.onclick = () => {
      document.querySelectorAll("#catalogueCategoryPills .cat-pill").forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      state.catalogue.category = pill.dataset.cat || "";
      state.catalogue.subcategory = "";
      renderCatalogueSubcategories();
      loadVisualCatalogue(true);
    };
  });

  // Subcategory filter
  const subFilter = $("catalogueSubcategoryFilter");
  if (subFilter) {
    subFilter.onchange = (e) => {
      state.catalogue.subcategory = e.target.value;
      loadVisualCatalogue(true);
    };
  }

  // Search input & button
  const searchInput = $("visualSearchInput");
  const searchBtn = $("visualSearchSubmitBtn");
  const clearBtn = $("visualSearchClearBtn");

  const executeSearch = () => {
    state.catalogue.q = searchInput ? searchInput.value.trim() : "";
    if (clearBtn) clearBtn.classList.toggle("hidden", !state.catalogue.q);
    loadVisualCatalogue(true);
  };

  if (searchBtn) searchBtn.onclick = executeSearch;
  if (searchInput) {
    searchInput.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        executeSearch();
      }
    };
    searchInput.oninput = () => {
      if (clearBtn) clearBtn.classList.toggle("hidden", !searchInput.value);
    };
  }
  if (clearBtn) {
    clearBtn.onclick = () => {
      if (searchInput) searchInput.value = "";
      clearBtn.classList.add("hidden");
      state.catalogue.q = "";
      loadVisualCatalogue(true);
    };
  }

  // Pagination buttons
  const prevBtn = $("catPrevPageBtn");
  const nextBtn = $("catNextPageBtn");
  if (prevBtn) {
    prevBtn.onclick = () => {
      if (state.catalogue.page > 0) {
        state.catalogue.page -= 1;
        loadVisualCatalogue(false);
      }
    };
  }
  if (nextBtn) {
    nextBtn.onclick = () => {
      if (state.catalogue.page < state.catalogue.totalPages - 1) {
        state.catalogue.page += 1;
        loadVisualCatalogue(false);
      }
    };
  }
}

// Initialization
document.addEventListener("DOMContentLoaded", async () => {
  updateAuthUi();
  bindStudioForms();
  bindCatalogueEvents();

  $("filterBtn").onclick = () => discover(true);
  $("loadMoreBtn").onclick = () => discover(false);
  $("searchInput").addEventListener("keydown", e => { if (e.key === "Enter") discover(true); });
  document.querySelectorAll(".category-strip button").forEach(b => b.onclick = () => {
    $("categoryFilter").value = b.dataset.category;
    location.hash = "discover";
    discover(true);
  });
  $("authBtn").onclick = () => state.user ? location.hash = "profile" : showAuth();
  $("profileLoginBtn").onclick = () => showAuth();
  $("logoutBtn").onclick = logout;
  $("authModeToggle").onclick = () => {
    state.authMode = state.authMode === "login" ? "register" : "login";
    updateAuthModal();
  };
  $("authForm").onsubmit = handleAuth;
  $("newCollectionBtn").onclick = () => showModal("collectionModal");
  $("collectionForm").onsubmit = createCollection;
  document.querySelectorAll("[data-close]").forEach(b => b.onclick = () => hideModal(b.dataset.close));
  document.querySelectorAll(".modal").forEach(m => m.addEventListener("click", e => { if (e.target === m) hideModal(m.id); }));

  try {
    await Promise.all([loadHome(), loadTrends(), loadProfile(), loadCatalogueTaxonomy()]);
    await Promise.all([loadStudio(), loadVisualCatalogue(true)]);
  } catch (e) {
    console.error(e);
    toast("Backend not reachable yet");
  }
});
