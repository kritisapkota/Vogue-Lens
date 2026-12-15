/**
 * Vogue Lens — Personal Fashion Magazine & Wardrobe Platform
 * Modular Vanilla JavaScript application.
 *
 * My Wardrobe is backed by Spring Boot REST endpoints (`/api/clothing`).
 * Other modules remain client-side until their backend endpoints are added.
 */

(() => {
  "use strict";

  /* ========================================================================
     1. CONSTANTS & STATIC SHORTCUT METADATA
     ======================================================================== */
  const CATEGORIES = ["All", "Tops", "Bottoms", "Dresses", "Outerwear", "Accessories"];
  const OCCASIONS = ["Casual", "Formal", "Party", "Office", "Festive"];
  const SEASONS = ["All Season", "Spring", "Summer", "Autumn", "Winter"];

  const QUICK_ACCESS_SHORTCUTS = Object.freeze([
    {
      view: "wardrobe",
      label: "My Wardrobe",
      sub: "Browse & organize",
      thumb: "images/illustrations/top-knit-sweater.svg"
    },
    {
      view: "outfit-studio",
      label: "Outfit Studio",
      sub: "Compose looks",
      thumb: "images/illustrations/outerwear-tailored-blazer.svg"
    },
    {
      view: "lookbook",
      label: "LookBook",
      sub: "Saved outfits",
      thumb: "images/illustrations/dress-midi-formal.svg"
    },
    {
      view: "moodboards",
      label: "Moodboards",
      sub: "Curate themes",
      thumb: "images/illustrations/accessory-silk-scarf.svg"
    }
  ]);

  /* ========================================================================
     2. BACKEND API BRIDGE (/api/health and /api/clothing)
     ======================================================================== */
  const ApiBridge = {
    async request(url, options = {}) {
      const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
      const headers = { Accept: "application/json", ...(options.headers || {}) };
      if (options.body && !isFormData && !headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
      }

      const res = await fetch(url, { ...options, headers });
      if (res.status === 204) {
        return null;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = data.error || data.message || `Request failed (${res.status})`;
        const error = new Error(message);
        error.status = res.status;
        error.fields = data.fields || null;
        throw error;
      }
      return data;
    },

    async checkServiceHealth() {
      if (window.location.protocol === "file:") {
        return { connected: false, label: "Offline (Local File)" };
      }
      try {
        const data = await this.request("/api/health");
        if (data && data.status === "UP") {
          return { connected: true, label: "Server Connected" };
        }
      } catch (_err) {
        // Fallback when backend is unavailable
      }
      return { connected: false, label: "Server Unreachable" };
    },

    listClothing(filters = {}) {
      const params = new URLSearchParams();
      if (filters.search && filters.search.trim()) {
        params.set("name", filters.search.trim());
      }
      if (filters.category && filters.category !== "All") {
        params.set("category", filters.category);
      }
      if (filters.color && filters.color !== "All") {
        params.set("color", filters.color);
      }
      if (filters.season && filters.season !== "All") {
        params.set("season", filters.season);
      }
      const query = params.toString();
      return this.request(`/api/clothing${query ? `?${query}` : ""}`);
    },

    getClothingById(id) {
      return this.request(`/api/clothing/${encodeURIComponent(id)}`);
    },

    createClothing(payload) {
      return this.request("/api/clothing", {
        method: "POST",
        body: JSON.stringify(payload)
      });
    },

    updateClothing(id, payload) {
      return this.request(`/api/clothing/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
    },

    deleteClothing(id) {
      return this.request(`/api/clothing/${encodeURIComponent(id)}`, {
        method: "DELETE"
      });
    },

    toggleClothingFavorite(id) {
      return this.request(`/api/clothing/${encodeURIComponent(id)}/favorite`, {
        method: "PATCH"
      });
    },

    uploadClothingImage(id, file) {
      const formData = new FormData();
      formData.append("file", file);
      return this.request(`/api/clothing/${encodeURIComponent(id)}/image`, {
        method: "POST",
        body: formData
      });
    },

    listOutfits() {
      return this.request("/api/outfits");
    },

    getOutfitById(id) {
      return this.request(`/api/outfits/${encodeURIComponent(id)}`);
    },

    createOutfit(payload) {
      return this.request("/api/outfits", {
        method: "POST",
        body: JSON.stringify(payload)
      });
    },

    updateOutfit(id, payload) {
      return this.request(`/api/outfits/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
    },

    deleteOutfit(id) {
      return this.request(`/api/outfits/${encodeURIComponent(id)}`, {
        method: "DELETE"
      });
    },

    toggleOutfitFavorite(id) {
      return this.request(`/api/outfits/${encodeURIComponent(id)}/favorite`, {
        method: "PATCH"
      });
    },

    listMoodboards() {
      return this.request("/api/moodboards");
    },

    getMoodboardById(id) {
      return this.request(`/api/moodboards/${encodeURIComponent(id)}`);
    },

    createMoodboard(payload) {
      return this.request("/api/moodboards", {
        method: "POST",
        body: JSON.stringify(payload)
      });
    },

    updateMoodboard(id, payload) {
      return this.request(`/api/moodboards/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
    },

    deleteMoodboard(id) {
      return this.request(`/api/moodboards/${encodeURIComponent(id)}`, {
        method: "DELETE"
      });
    }
  };

  /* ========================================================================
     3. APPLICATION STATE
     ======================================================================== */
  const VIEW_LABELS = {
    dashboard: "Dashboard",
    wardrobe: "My Wardrobe",
    "outfit-studio": "Outfit Studio",
    lookbook: "LookBook",
    favorites: "Favorites",
    moodboards: "Moodboards",
    analytics: "Wardrobe Analytics"
  };

  const state = {
    activeView: "dashboard",
    clothing: [],
    wardrobeItems: [],
    wardrobeLoading: true,
    wardrobeError: null,
    outfits: [],
    moodboards: [],
    wardrobeFilters: {
      category: "All",
      color: "All",
      season: "All",
      search: ""
    },
    studio: {
      category: "All",
      selectedIds: [],
      editingOutfitId: null,
      name: "",
      occasion: "Casual",
      season: "All Season",
      submitting: false
    },
    favoritesTab: "all",
    itemFormPhotoDataUrl: "",
    itemFormSelectedFile: null,
    itemFormImageRemoved: false,
    itemFormSubmitting: false,
    activeMoodboardId: null,
    moodboardPickerMode: null,
    confirmCallback: null,
    searchDebounceTimer: null,
    toastTimer: null
  };

  /* ========================================================================
     4. DOM REFERENCES
     ======================================================================== */
  const dom = {
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    menuToggleBtn: document.getElementById("menuToggleBtn"),
    sidebarCloseBtn: document.getElementById("sidebarCloseBtn"),
    navItems: document.querySelectorAll(".nav-item[data-view]"),
    viewSections: document.querySelectorAll(".view-section[data-section]"),
    topbarTitle: document.getElementById("topbarTitle"),
    serviceStatus: document.getElementById("serviceStatus"),

    // Dashboard
    recentClothingGrid: document.getElementById("recentClothingGrid"),
    quickAccessGrid: document.getElementById("quickAccessGrid"),

    // My Wardrobe
    openAddItemBtn: document.getElementById("openAddItemBtn"),
    wardrobeCategoryBar: document.getElementById("wardrobeCategoryBar"),
    wardrobeSearchInput: document.getElementById("wardrobeSearchInput"),
    wardrobeColorFilter: document.getElementById("wardrobeColorFilter"),
    wardrobeSeasonFilter: document.getElementById("wardrobeSeasonFilter"),
    wardrobeGrid: document.getElementById("wardrobeGrid"),

    // Outfit Studio
    studioWorkspaceContainer: document.getElementById("studioWorkspaceContainer"),

    // LookBook
    lookbookGallery: document.getElementById("lookbookGallery"),

    // Favorites
    favoritesTabs: document.getElementById("favoritesTabs"),
    favoritesContent: document.getElementById("favoritesContent"),

    // Moodboards
    openCreateMoodboardBtn: document.getElementById("openCreateMoodboardBtn"),
    moodboardsGrid: document.getElementById("moodboardsGrid"),

    // Analytics
    analyticsContainer: document.getElementById("analyticsContainer"),

    // Modals
    modalBackdrop: document.getElementById("modalBackdrop"),
    modals: document.querySelectorAll(".editorial-modal"),
    itemFormModal: document.getElementById("itemFormModal"),
    itemFormModalTitle: document.getElementById("itemFormModalTitle"),
    itemForm: document.getElementById("itemForm"),
    itemFormId: document.getElementById("itemFormId"),
    itemPhotoInput: document.getElementById("itemPhotoInput"),
    selectPhotoBtn: document.getElementById("selectPhotoBtn"),
    removePhotoBtn: document.getElementById("removePhotoBtn"),
    itemImagePreviewImg: document.getElementById("itemImagePreviewImg"),
    itemImagePlaceholder: document.getElementById("itemImagePlaceholder"),
    itemNameInput: document.getElementById("itemNameInput"),
    itemCategoryInput: document.getElementById("itemCategoryInput"),
    itemSeasonInput: document.getElementById("itemSeasonInput"),
    itemColorInput: document.getElementById("itemColorInput"),
    itemImageUrlInput: document.getElementById("itemImageUrlInput"),
    itemFavoriteInput: document.getElementById("itemFavoriteInput"),
    itemNameError: document.getElementById("itemNameError"),
    itemCategoryError: document.getElementById("itemCategoryError"),
    itemFormError: document.getElementById("itemFormError"),
    saveItemSubmitBtn: document.getElementById("saveItemSubmitBtn"),

    itemDetailModal: document.getElementById("itemDetailModal"),
    itemDetailTitle: document.getElementById("itemDetailTitle"),
    itemDetailBody: document.getElementById("itemDetailBody"),

    outfitDetailModal: document.getElementById("outfitDetailModal"),
    outfitDetailTitle: document.getElementById("outfitDetailTitle"),
    outfitDetailBody: document.getElementById("outfitDetailBody"),

    moodboardFormModal: document.getElementById("moodboardFormModal"),
    moodboardFormTitle: document.getElementById("moodboardFormTitle"),
    moodboardForm: document.getElementById("moodboardForm"),
    moodboardFormId: document.getElementById("moodboardFormId"),
    moodboardNameInput: document.getElementById("moodboardNameInput"),
    moodboardDescInput: document.getElementById("moodboardDescInput"),
    moodboardNameError: document.getElementById("moodboardNameError"),

    moodboardDetailModal: document.getElementById("moodboardDetailModal"),
    moodboardDetailTitle: document.getElementById("moodboardDetailTitle"),
    moodboardDetailBody: document.getElementById("moodboardDetailBody"),

    confirmModal: document.getElementById("confirmModal"),
    confirmModalTitle: document.getElementById("confirmModalTitle"),
    confirmModalMessage: document.getElementById("confirmModalMessage"),
    confirmModalActionBtn: document.getElementById("confirmModalActionBtn"),

    editorialToast: document.getElementById("editorialToast")
  };

  /* ========================================================================
     5. UTILITIES & SHARED RENDER HELPERS
     ======================================================================== */
  function escapeHtml(value = "") {
    return String(value).replace(/[&<>'"]/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&#39;",
      '"': "&quot;"
    }[ch]));
  }

  function showToast(message) {
    if (!dom.editorialToast) return;
    dom.editorialToast.textContent = message;
    dom.editorialToast.hidden = false;
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => {
      dom.editorialToast.hidden = true;
    }, 2800);
  }

  function getItemById(id) {
    const key = String(id);
    return (
      state.clothing.find((item) => String(item.id) === key) ||
      state.wardrobeItems.find((item) => String(item.id) === key) ||
      null
    );
  }

  function getOutfitById(id) {
    const key = String(id);
    return state.outfits.find((outfit) => String(outfit.id) === key) || null;
  }

  function isIllustrationUrl(url) {
    if (!url) return false;
    const lower = url.toLowerCase();
    return lower.startsWith("images/illustrations/") || lower.endsWith(".svg");
  }

  function resolveDisplayImage(item) {
    if (!item) return { src: "", placeholderLabel: "No image", isIllustration: false };
    const url = (item.imageUrl || "").trim();
    if (!url) {
      return { src: "", placeholderLabel: "No image", isIllustration: false };
    }
    return {
      src: url,
      placeholderLabel: "",
      isIllustration: isIllustrationUrl(url)
    };
  }

  function getPlaceholderSvg(label = "No photograph") {
    return `
      <div class="garment-placeholder">
        <div>
          <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true">
            <path d="M32 14a4 4 0 0 1 4 4c0 1.4-.8 2.6-2 3.3V24l16 10a3 3 0 0 1-1.6 5.5H15.6A3 3 0 0 1 14 34l16-10v-2.7A4 4 0 0 1 32 14Z"></path>
          </svg>
          <span>${escapeHtml(label)}</span>
        </div>
      </div>
    `;
  }

  function renderItemMediaHtml(item, altFallback = "Clothing piece") {
    const media = resolveDisplayImage(item);
    if (!media.src) {
      return getPlaceholderSvg(media.placeholderLabel || "No image");
    }
    const imgClass = media.isIllustration ? "garment-img is-illustration" : "garment-img";
    return `
      <img
        src="${escapeHtml(media.src)}"
        alt="${escapeHtml(item.name || altFallback)}"
        class="${imgClass}"
        loading="lazy"
        data-fallback-img
      >
    `;
  }

  function attachImageFallbacks(container = document) {
    container.querySelectorAll("img[data-fallback-img]").forEach((img) => {
      if (img.dataset.fallbackBound) return;
      img.dataset.fallbackBound = "true";
      img.addEventListener("error", () => {
        const parent = img.parentElement;
        if (parent) {
          parent.innerHTML = getPlaceholderSvg("Image unavailable");
        }
      });
    });
  }

  function heartIconSvg() {
    return `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
        <path d="M12 20.25s-7-4.35-9.2-8.4C1.2 8.9 3.1 5 6.9 5c2.1 0 3.7 1.1 5.1 2.8C13.4 6.1 15 5 17.1 5c3.8 0 5.7 3.9 4.1 6.85-2.2 4.05-9.2 8.4-9.2 8.4Z" />
      </svg>
    `;
  }

  function hasActiveWardrobeFilters() {
    const f = state.wardrobeFilters;
    return (
      f.category !== "All" ||
      f.color !== "All" ||
      f.season !== "All" ||
      Boolean(f.search.trim())
    );
  }

  /* ========================================================================
     6. DATABASE SYNC (/api/clothing, /api/outfits, /api/moodboards)
     ======================================================================== */
  function normalizeOutfit(outfit) {
    const items = Array.isArray(outfit && outfit.items) ? outfit.items : [];
    return {
      ...outfit,
      items,
      itemIds: items.map((item) => item.id)
    };
  }

  function normalizeMoodboard(board) {
    const clothingItems = Array.isArray(board && board.clothingItems) ? board.clothingItems : [];
    const outfits = Array.isArray(board && board.outfits) ? board.outfits.map(normalizeOutfit) : [];
    return {
      ...board,
      clothingItems,
      outfits,
      clothingIds: clothingItems.map((c) => String(c.id)),
      outfitIds: outfits.map((o) => String(o.id))
    };
  }

  function getMoodboardById(id) {
    const key = String(id);
    return state.moodboards.find((b) => String(b.id) === key) || null;
  }

  async function loadClothingData({ showLoading = false } = {}) {
    if (showLoading) {
      state.wardrobeLoading = true;
      state.wardrobeError = null;
      renderWardrobeGrid();
    }

    try {
      const filtersActive = hasActiveWardrobeFilters();
      const [allItems, filteredItems, outfits, moodboards] = await Promise.all([
        ApiBridge.listClothing(),
        filtersActive ? ApiBridge.listClothing(state.wardrobeFilters) : Promise.resolve(null),
        ApiBridge.listOutfits().catch(() => state.outfits),
        ApiBridge.listMoodboards().catch(() => state.moodboards)
      ]);

      state.clothing = Array.isArray(allItems) ? allItems : [];
      state.wardrobeItems = filtersActive
        ? (Array.isArray(filteredItems) ? filteredItems : [])
        : state.clothing;
      if (Array.isArray(outfits)) {
        state.outfits = outfits.map(normalizeOutfit);
      }
      if (Array.isArray(moodboards)) {
        state.moodboards = moodboards.map(normalizeMoodboard);
      }
      state.wardrobeLoading = false;
      state.wardrobeError = null;
      refreshAllViews();
    } catch (err) {
      state.wardrobeLoading = false;
      state.wardrobeError = err.message || "Unable to connect to the wardrobe service.";
      renderWardrobeGrid();
      renderDashboard();
    }
  }

  async function loadOutfitsData() {
    try {
      const [outfits, moodboards] = await Promise.all([
        ApiBridge.listOutfits(),
        ApiBridge.listMoodboards().catch(() => null)
      ]);
      state.outfits = Array.isArray(outfits) ? outfits.map(normalizeOutfit) : [];
      if (Array.isArray(moodboards)) {
        state.moodboards = moodboards.map(normalizeMoodboard);
      }
      refreshAllViews();
    } catch (err) {
      showToast(err.message || "Unable to load saved outfits.");
    }
  }

  async function loadMoodboardsData() {
    try {
      const moodboards = await ApiBridge.listMoodboards();
      state.moodboards = Array.isArray(moodboards) ? moodboards.map(normalizeMoodboard) : [];
      refreshAllViews();
    } catch (err) {
      showToast(err.message || "Unable to load moodboards.");
    }
  }

  async function loadFilteredWardrobe() {
    state.wardrobeLoading = true;
    state.wardrobeError = null;
    renderWardrobeGrid();

    try {
      const items = await ApiBridge.listClothing(state.wardrobeFilters);
      state.wardrobeItems = Array.isArray(items) ? items : [];
      state.wardrobeLoading = false;
      state.wardrobeError = null;
      renderWardrobeGrid();
    } catch (err) {
      state.wardrobeLoading = false;
      state.wardrobeError = err.message || "Failed to filter wardrobe items.";
      renderWardrobeGrid();
    }
  }

  /* ========================================================================
     7. DASHBOARD RENDERING
     ======================================================================== */
  function renderDashboard() {
    renderRecentClothing();
    renderQuickAccess();
  }

  function renderRecentClothing() {
    if (!dom.recentClothingGrid) return;

    if (state.wardrobeLoading && state.clothing.length === 0) {
      dom.recentClothingGrid.innerHTML = `
        <div class="empty-state-box">
          <p class="empty-state-text">Loading recently added pieces...</p>
        </div>
      `;
      return;
    }

    if (state.wardrobeError && state.clothing.length === 0) {
      dom.recentClothingGrid.innerHTML = `
        <div class="empty-state-box">
          <p class="empty-state-title">Unable to load wardrobe.</p>
          <p class="empty-state-text">${escapeHtml(state.wardrobeError)}</p>
          <button type="button" class="btn-secondary btn-sm" id="retryDashboardLoadBtn">Retry</button>
        </div>
      `;
      return;
    }

    const recentItems = state.clothing.slice(0, 4);

    if (recentItems.length === 0) {
      dom.recentClothingGrid.innerHTML = `
        <div class="empty-state-box">
          <p class="empty-state-title">No pieces added yet.</p>
          <p class="empty-state-text">Add your first garment in My Wardrobe to see recent additions here.</p>
          <button type="button" class="btn-primary btn-sm" data-nav-target="wardrobe">Go to My Wardrobe</button>
        </div>
      `;
      return;
    }

    dom.recentClothingGrid.innerHTML = recentItems
      .map(
        (item) => `
          <article class="garment-card">
            <div class="garment-media">
              <button type="button" class="garment-media-btn" data-view-item="${escapeHtml(item.id)}" aria-label="View ${escapeHtml(item.name)}">
                ${renderItemMediaHtml(item)}
              </button>
            </div>
            <div class="garment-info">
              <span class="garment-category">${escapeHtml(item.category)}</span>
              <h3 class="garment-name">${escapeHtml(item.name)}</h3>
            </div>
          </article>
        `
      )
      .join("");

    attachImageFallbacks(dom.recentClothingGrid);
  }

  function renderQuickAccess() {
    if (!dom.quickAccessGrid) return;
    dom.quickAccessGrid.innerHTML = QUICK_ACCESS_SHORTCUTS.map(
      (shortcut) => `
        <button type="button" class="quick-access-card" data-nav-target="${escapeHtml(shortcut.view)}">
          <div class="quick-access-thumb" aria-hidden="true">
            <img src="${escapeHtml(shortcut.thumb)}" alt="" loading="lazy" data-fallback-img>
          </div>
          <div>
            <span class="quick-access-label">${escapeHtml(shortcut.label)}</span>
            <span class="quick-access-sub">${escapeHtml(shortcut.sub)}</span>
          </div>
        </button>
      `
    ).join("");

    attachImageFallbacks(dom.quickAccessGrid);
  }

  /* ========================================================================
     8. MY WARDROBE RENDERING
     ======================================================================== */
  function renderWardrobe() {
    renderWardrobeFilterControls();
    renderWardrobeGrid();
  }

  function renderWardrobeFilterControls() {
    if (dom.wardrobeCategoryBar) {
      dom.wardrobeCategoryBar.innerHTML = CATEGORIES.map((cat) => {
        const active = state.wardrobeFilters.category === cat;
        return `
          <button
            type="button"
            class="category-pill${active ? " is-active" : ""}"
            data-wardrobe-cat="${escapeHtml(cat)}"
            aria-pressed="${active}"
          >
            ${escapeHtml(cat)}
          </button>
        `;
      }).join("");
    }

    if (dom.wardrobeColorFilter) {
      const colors = ["All", ...new Set(state.clothing.map((i) => i.color).filter(Boolean))];
      if (!colors.includes(state.wardrobeFilters.color)) {
        colors.push(state.wardrobeFilters.color);
      }
      dom.wardrobeColorFilter.innerHTML = colors
        .map(
          (color) =>
            `<option value="${escapeHtml(color)}"${state.wardrobeFilters.color === color ? " selected" : ""}>${
              color === "All" ? "All Colours" : escapeHtml(color)
            }</option>`
        )
        .join("");
    }

    if (dom.wardrobeSeasonFilter) {
      const seasons = ["All", ...SEASONS];
      dom.wardrobeSeasonFilter.innerHTML = seasons
        .map(
          (season) =>
            `<option value="${escapeHtml(season)}"${state.wardrobeFilters.season === season ? " selected" : ""}>${
              season === "All" ? "All Seasons" : escapeHtml(season)
            }</option>`
        )
        .join("");
    }
  }

  function createGarmentCardHtml(item, { showManageActions = true } = {}) {
    const secondaryParts = [item.color, item.season].filter(Boolean).join(" · ");
    const fav = Boolean(item.isFavorite);
    const favClass = fav ? " is-favorite" : "";

    return `
      <article class="garment-card" data-item-id="${escapeHtml(item.id)}">
        <div class="garment-media">
          <button
            type="button"
            class="icon-action-btn favorite-btn${favClass}"
            data-toggle-fav-item="${escapeHtml(item.id)}"
            aria-label="${fav ? "Remove from favorites" : "Add to favorites"}"
            aria-pressed="${fav}"
          >
            ${heartIconSvg()}
          </button>

          <button type="button" class="garment-media-btn" data-view-item="${escapeHtml(item.id)}" aria-label="View details for ${escapeHtml(item.name)}">
            ${renderItemMediaHtml(item)}
          </button>

          ${
            showManageActions
              ? `
                <div class="garment-actions-bar">
                  <button type="button" class="icon-action-btn" data-view-item="${escapeHtml(item.id)}" title="View details" aria-label="View details for ${escapeHtml(item.name)}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </button>
                  <button type="button" class="icon-action-btn" data-edit-item="${escapeHtml(item.id)}" title="Edit item" aria-label="Edit ${escapeHtml(item.name)}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                      <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                  </button>
                  <button type="button" class="icon-action-btn" data-delete-item="${escapeHtml(item.id)}" title="Delete item" aria-label="Delete ${escapeHtml(item.name)}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                      <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
                    </svg>
                  </button>
                </div>
              `
              : ""
          }
        </div>
        <div class="garment-info">
          <span class="garment-category">${escapeHtml(item.category)}</span>
          <h3 class="garment-name">${escapeHtml(item.name)}</h3>
          ${secondaryParts ? `<span class="garment-secondary">${escapeHtml(secondaryParts)}</span>` : ""}
        </div>
      </article>
    `;
  }

  function renderWardrobeGrid() {
    if (!dom.wardrobeGrid) return;

    if (state.wardrobeLoading) {
      dom.wardrobeGrid.innerHTML = `
        <div class="empty-state-box">
          <h2 class="empty-state-title">Loading your wardrobe...</h2>
          <p class="empty-state-text">Fetching your saved pieces from the archive.</p>
        </div>
      `;
      return;
    }

    if (state.wardrobeError) {
      dom.wardrobeGrid.innerHTML = `
        <div class="empty-state-box">
          <h2 class="empty-state-title">Unable to load wardrobe.</h2>
          <p class="empty-state-text">${escapeHtml(state.wardrobeError)}</p>
          <button type="button" class="btn-primary btn-sm" id="retryWardrobeLoadBtn">Retry</button>
        </div>
      `;
      return;
    }

    if (state.clothing.length === 0 && !hasActiveWardrobeFilters()) {
      dom.wardrobeGrid.innerHTML = `
        <div class="empty-state-box">
          <svg class="empty-state-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
            <path d="M32 14a4 4 0 0 1 4 4c0 1.4-.8 2.6-2 3.3V24l16 10a3 3 0 0 1-1.6 5.5H15.6A3 3 0 0 1 14 34l16-10v-2.7A4 4 0 0 1 32 14Z"></path>
            <path d="M12 48h40"></path>
          </svg>
          <h2 class="empty-state-title">Your wardrobe starts here.</h2>
          <p class="empty-state-text">Add clothing pieces to start organizing your collection and building outfits.</p>
          <button type="button" class="btn-primary" id="emptyAddFirstItemBtn">Add Your First Item</button>
        </div>
      `;
      return;
    }

    if (state.wardrobeItems.length === 0) {
      dom.wardrobeGrid.innerHTML = `
        <div class="empty-state-box">
          <h2 class="empty-state-title">No matching pieces found.</h2>
          <p class="empty-state-text">Try adjusting your category, colour, season, or search filter.</p>
          <button type="button" class="btn-secondary btn-sm" id="resetWardrobeFiltersBtn">Reset Filters</button>
        </div>
      `;
      return;
    }

    dom.wardrobeGrid.innerHTML = state.wardrobeItems.map((item) => createGarmentCardHtml(item)).join("");
    attachImageFallbacks(dom.wardrobeGrid);
  }

  /* ========================================================================
     9. OUTFIT STUDIO
     ======================================================================== */
  function renderOutfitStudio() {
    if (!dom.studioWorkspaceContainer) return;

    if (state.clothing.length === 0) {
      dom.studioWorkspaceContainer.innerHTML = `
        <div class="empty-state-box">
          <h2 class="empty-state-title">Your wardrobe is currently empty.</h2>
          <p class="empty-state-text">Add clothing items to My Wardrobe first before composing outfits in Outfit Studio.</p>
          <button type="button" class="btn-primary" data-nav-target="wardrobe">Go to My Wardrobe</button>
        </div>
      `;
      return;
    }

    state.studio.selectedIds = state.studio.selectedIds
      .map(String)
      .filter((id) => Boolean(getItemById(id)));

    const filteredItems =
      state.studio.category === "All"
        ? state.clothing
        : state.clothing.filter((item) => item.category === state.studio.category);

    const selectedItems = state.studio.selectedIds.map(getItemById).filter(Boolean);

    dom.studioWorkspaceContainer.innerHTML = `
      <div class="studio-layout">
        <section class="studio-panel" aria-label="Clothing Selection">
          <h2 class="studio-panel-title">Select Pieces</h2>
          <div class="category-pills" role="group" aria-label="Filter studio pieces by category">
            ${CATEGORIES.map((cat) => {
              const active = state.studio.category === cat;
              return `<button type="button" class="category-pill${active ? " is-active" : ""}" data-studio-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`;
            }).join("")}
          </div>

          <div class="studio-selection-grid">
            ${
              filteredItems.length
                ? filteredItems
                    .map((item) => {
                      const isSelected = state.studio.selectedIds.includes(String(item.id));
                      return `
                        <button
                          type="button"
                          class="studio-select-card${isSelected ? " is-selected" : ""}"
                          data-studio-toggle="${escapeHtml(item.id)}"
                          aria-pressed="${isSelected}"
                        >
                          ${isSelected ? `<span class="studio-select-badge" aria-hidden="true">&#10003;</span>` : ""}
                          <div class="studio-select-thumb">
                            ${renderItemMediaHtml(item)}
                          </div>
                          <div class="studio-select-meta">
                            <span class="studio-select-name">${escapeHtml(item.name)}</span>
                            <span class="studio-select-cat">${escapeHtml(item.category)}</span>
                          </div>
                        </button>
                      `;
                    })
                    .join("")
                : `<div class="empty-state-box"><p class="empty-state-text">No pieces in ${escapeHtml(state.studio.category)}.</p></div>`
            }
          </div>
        </section>

        <section class="studio-panel" aria-label="Outfit Preview and Details">
          <h2 class="studio-panel-title">Outfit Preview (${selectedItems.length})</h2>
          <div class="outfit-preview-board">
            ${
              selectedItems.length
                ? `
                  <div class="outfit-preview-items">
                    ${selectedItems
                      .map((item) => {
                        const media = resolveDisplayImage(item);
                        return `
                          <div class="outfit-preview-chip">
                            ${
                              media.src
                                ? `<img src="${escapeHtml(media.src)}" alt="${escapeHtml(item.name)}" class="${media.isIllustration ? "" : "is-photo"}" data-fallback-img>`
                                : ""
                            }
                            <div class="outfit-preview-chip-text">
                              <strong>${escapeHtml(item.name)}</strong>
                              <span>${escapeHtml(item.category)}</span>
                            </div>
                            <button type="button" class="remove-piece-btn" data-studio-remove="${escapeHtml(item.id)}" aria-label="Remove ${escapeHtml(item.name)}">&times;</button>
                          </div>
                        `;
                      })
                      .join("")}
                  </div>
                `
                : `<p class="empty-state-text" style="text-align:center;margin:46px auto;">Select clothing pieces from the left to compose an outfit.</p>`
            }
          </div>

          <form id="studioOutfitForm" class="form-stack" novalidate>
            <div class="form-field">
              <label for="studioOutfitName">Outfit Name <span aria-hidden="true">*</span></label>
              <input
                type="text"
                id="studioOutfitName"
                class="editorial-input"
                placeholder="e.g., Autumn Gallery Look"
                value="${escapeHtml(state.studio.name)}"
                maxlength="120"
              >
              <p class="field-error" id="studioOutfitError" hidden></p>
            </div>

            <div class="form-row-2">
              <div class="form-field">
                <label for="studioOccasionSelect">Occasion</label>
                <select id="studioOccasionSelect" class="editorial-select">
                  ${OCCASIONS.map(
                    (occ) => `<option value="${escapeHtml(occ)}"${state.studio.occasion === occ ? " selected" : ""}>${escapeHtml(occ)}</option>`
                  ).join("")}
                </select>
              </div>
              <div class="form-field">
                <label for="studioSeasonSelect">Season</label>
                <select id="studioSeasonSelect" class="editorial-select">
                  ${SEASONS.map(
                    (sea) => `<option value="${escapeHtml(sea)}"${state.studio.season === sea ? " selected" : ""}>${escapeHtml(sea)}</option>`
                  ).join("")}
                </select>
              </div>
            </div>

            <div class="studio-actions-row">
              <button type="submit" class="btn-primary" id="studioSaveBtn">${state.studio.editingOutfitId ? "Update Outfit" : "Save Outfit"}</button>
              <button type="button" class="btn-secondary" id="studioClearBtn">Clear Selection</button>
              <button type="button" class="btn-text-link" id="studioCancelBtn">Cancel</button>
            </div>
          </form>
        </section>
      </div>

      ${
        state.outfits.length
          ? `
            <section class="page-block" aria-labelledby="studioSavedOutfitsHeading">
              <div class="section-header">
                <h2 class="section-title" id="studioSavedOutfitsHeading">Saved Outfits</h2>
                <button type="button" class="btn-text-link" data-nav-target="lookbook">Open LookBook &rarr;</button>
              </div>
              <div class="lookbook-gallery">
                ${state.outfits.map((outfit) => createOutfitCardHtml(outfit)).join("")}
              </div>
            </section>
          `
          : ""
      }
    `;

    attachImageFallbacks(dom.studioWorkspaceContainer);
  }

  /* ========================================================================
     10. LOOKBOOK
     ======================================================================== */
  function buildOutfitCollageHtml(outfit, maxTiles = 4) {
    const items = outfit.itemIds.map(getItemById).filter(Boolean).slice(0, maxTiles);
    if (items.length === 0) {
      return `<div class="lookbook-collage count-1"><div class="lookbook-tile">${getPlaceholderSvg("No pieces")}</div></div>`;
    }
    const countClass = items.length === 1 ? "count-1" : items.length === 3 ? "count-3" : "";
    return `
      <div class="lookbook-collage ${countClass}" data-view-outfit="${escapeHtml(outfit.id)}">
        ${items.map((item) => `<div class="lookbook-tile">${renderItemMediaHtml(item)}</div>`).join("")}
      </div>
    `;
  }

  function createOutfitCardHtml(outfit, { showDelete = true } = {}) {
    const fav = Boolean(outfit.isFavorite);
    const favClass = fav ? " is-favorite" : "";
    const meta = [outfit.occasion, outfit.season].filter(Boolean).join(" · ");

    return `
      <article class="lookbook-card" data-outfit-id="${escapeHtml(outfit.id)}">
        <div style="position:relative;">
          <button
            type="button"
            class="icon-action-btn favorite-btn${favClass}"
            data-toggle-fav-outfit="${escapeHtml(outfit.id)}"
            aria-label="${fav ? "Remove outfit from favorites" : "Add outfit to favorites"}"
            aria-pressed="${fav}"
          >
            ${heartIconSvg()}
          </button>
          ${buildOutfitCollageHtml(outfit)}
        </div>
        <div class="lookbook-body">
          <div class="lookbook-header-row">
            <div>
              <h3 class="lookbook-title">${escapeHtml(outfit.name)}</h3>
              <p class="lookbook-meta">${escapeHtml(meta)}</p>
            </div>
          </div>
          <div class="lookbook-footer-actions">
            <button type="button" class="btn-text-link" data-view-outfit="${escapeHtml(outfit.id)}">
              View ${outfit.itemIds.length} piece${outfit.itemIds.length === 1 ? "" : "s"}
            </button>
            ${
              showDelete
                ? `<button type="button" class="icon-action-btn" data-delete-outfit="${escapeHtml(outfit.id)}" title="Delete outfit" aria-label="Delete ${escapeHtml(outfit.name)}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                      <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
                    </svg>
                  </button>`
                : ""
            }
          </div>
        </div>
      </article>
    `;
  }

  function renderLookBook() {
    if (!dom.lookbookGallery) return;

    if (state.outfits.length === 0) {
      dom.lookbookGallery.innerHTML = `
        <div class="empty-state-box">
          <h2 class="empty-state-title">Your LookBook is waiting for its first look.</h2>
          <p class="empty-state-text">Combine clothing from your wardrobe in Outfit Studio to save outfits here.</p>
          <button type="button" class="btn-primary" data-nav-target="outfit-studio">Create Outfit</button>
        </div>
      `;
      return;
    }

    dom.lookbookGallery.innerHTML = state.outfits.map((outfit) => createOutfitCardHtml(outfit)).join("");
    attachImageFallbacks(dom.lookbookGallery);
  }

  /* ========================================================================
     11. FAVORITES
     ======================================================================== */
  function renderFavorites() {
    if (!dom.favoritesContent) return;

    const favClothing = state.clothing.filter((item) => Boolean(item.isFavorite));
    const favOutfits = state.outfits.filter((outfit) => Boolean(outfit.isFavorite));

    if (dom.favoritesTabs) {
      dom.favoritesTabs.querySelectorAll("[data-fav-tab]").forEach((btn) => {
        const active = btn.dataset.favTab === state.favoritesTab;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
    }

    const showClothing = state.favoritesTab === "all" || state.favoritesTab === "clothing";
    const showOutfits = state.favoritesTab === "all" || state.favoritesTab === "outfits";

    let html = "";

    if (showClothing) {
      html += `
        <section class="favorites-section" aria-labelledby="favClothingHeading">
          <div class="section-header">
            <h2 class="section-title" id="favClothingHeading">Favorite Clothing</h2>
            <span class="section-caption">${favClothing.length} piece${favClothing.length === 1 ? "" : "s"}</span>
          </div>
          <div class="wardrobe-grid">
            ${
              favClothing.length
                ? favClothing.map((item) => createGarmentCardHtml(item, { showManageActions: false })).join("")
                : `<div class="empty-state-box">
                    <h3 class="empty-state-title">No favorite clothing yet.</h3>
                    <p class="empty-state-text">Tap the heart icon on any garment in My Wardrobe to save it here.</p>
                    <button type="button" class="btn-secondary btn-sm" data-nav-target="wardrobe">Browse My Wardrobe</button>
                  </div>`
            }
          </div>
        </section>
      `;
    }

    if (showOutfits) {
      html += `
        <section class="favorites-section" aria-labelledby="favOutfitsHeading">
          <div class="section-header">
            <h2 class="section-title" id="favOutfitsHeading">Favorite Outfits</h2>
            <span class="section-caption">${favOutfits.length} look${favOutfits.length === 1 ? "" : "s"}</span>
          </div>
          ${
            favOutfits.length
              ? `<div class="lookbook-gallery">${favOutfits.map((outfit) => createOutfitCardHtml(outfit, { showDelete: false })).join("")}</div>`
              : `<div class="empty-state-box">
                  <h3 class="empty-state-title">No favorite outfits yet.</h3>
                  <p class="empty-state-text">Mark looks as favorites in your LookBook to collect them here.</p>
                  <button type="button" class="btn-secondary btn-sm" data-nav-target="lookbook">Open LookBook</button>
                </div>`
          }
        </section>
      `;
    }

    dom.favoritesContent.innerHTML = html;
    attachImageFallbacks(dom.favoritesContent);
  }

  /* ========================================================================
     12. MOODBOARDS
     ======================================================================== */
  function collectMoodboardPreviewItems(board) {
    const previews = [];
    board.clothingIds.forEach((id) => {
      const item = getItemById(id);
      if (item) previews.push(item);
    });
    board.outfitIds.forEach((outfitId) => {
      const outfit = getOutfitById(outfitId);
      if (outfit) {
        outfit.itemIds.forEach((id) => {
          const item = getItemById(id);
          if (item && !previews.some((p) => String(p.id) === String(item.id))) {
            previews.push(item);
          }
        });
      }
    });
    return previews.slice(0, 4);
  }

  function renderMoodboards() {
    if (!dom.moodboardsGrid) return;

    if (state.moodboards.length === 0) {
      dom.moodboardsGrid.innerHTML = `
        <div class="empty-state-box">
          <h2 class="empty-state-title">Create collections that reflect your style.</h2>
          <p class="empty-state-text">Group garments and saved outfits into focused visual moodboards.</p>
          <button type="button" class="btn-primary" id="emptyCreateMoodboardBtn">Create Moodboard</button>
        </div>
      `;
      return;
    }

    dom.moodboardsGrid.innerHTML = state.moodboards
      .map((board) => {
        const previews = collectMoodboardPreviewItems(board);
        const totalSaved = board.clothingIds.length + board.outfitIds.length;
        const tiles = Array.from({ length: 4 }, (_, index) => {
          const item = previews[index];
          return item
            ? `<div class="moodboard-tile">${renderItemMediaHtml(item)}</div>`
            : `<div class="moodboard-tile moodboard-tile-empty">Empty</div>`;
        }).join("");

        return `
          <article class="moodboard-card" data-open-moodboard="${escapeHtml(board.id)}" tabindex="0" role="button" aria-label="Open moodboard ${escapeHtml(board.name)}">
            <div class="moodboard-collage">${tiles}</div>
            <div class="moodboard-body">
              <h3 class="moodboard-title">${escapeHtml(board.name)}</h3>
              <p class="moodboard-desc">${escapeHtml(board.description || "Curated style collection")}</p>
              <span class="moodboard-count">${totalSaved} saved item${totalSaved === 1 ? "" : "s"}</span>
            </div>
          </article>
        `;
      })
      .join("");

    attachImageFallbacks(dom.moodboardsGrid);
  }

  /* ========================================================================
     13. ANALYTICS
     ======================================================================== */
  function buildDistributionMap(items, keyFn) {
    const counts = new Map();
    items.forEach((item) => {
      const key = keyFn(item) || "Unspecified";
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }

  function renderDistributionBars(entries, total) {
    if (entries.length === 0 || total === 0) {
      return `<p class="empty-state-text">No data available yet.</p>`;
    }
    return `
      <div class="bar-list">
        ${entries
          .map(([label, count]) => {
            const pct = Math.round((count / total) * 100);
            return `
              <div class="bar-row">
                <div class="bar-row-head">
                  <span>${escapeHtml(label)}</span>
                  <span>${count} (${pct}%)</span>
                </div>
                <div class="bar-track">
                  <div class="bar-fill" style="width: ${pct}%;"></div>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function renderAnalytics() {
    if (!dom.analyticsContainer) return;

    const totalItems = state.clothing.length;
    const categoryEntries = buildDistributionMap(state.clothing, (i) => i.category);
    const colorEntries = buildDistributionMap(state.clothing, (i) => i.color);
    const seasonEntries = buildDistributionMap(state.clothing, (i) => i.season);
    const favCount = state.clothing.filter((i) => Boolean(i.isFavorite)).length;
    const outfitsCount = state.outfits.length;

    if (totalItems === 0) {
      dom.analyticsContainer.innerHTML = `
        <div class="empty-state-box">
          <h2 class="empty-state-title">No wardrobe data to analyze yet.</h2>
          <p class="empty-state-text">Add clothing items and compose outfits to view distribution insights here.</p>
          <button type="button" class="btn-primary" data-nav-target="wardrobe">Add Clothing Items</button>
        </div>
      `;
      return;
    }

    const summaryCards = [
      { label: "Total Items", value: totalItems },
      { label: "Categories", value: categoryEntries.length },
      { label: "Favorites", value: favCount },
      { label: "Saved Outfits", value: outfitsCount }
    ];

    dom.analyticsContainer.innerHTML = `
      <div class="analytics-summary-grid">
        ${summaryCards
          .map(
            (c) => `
              <article class="overview-card">
                <span class="overview-label">${escapeHtml(c.label)}</span>
                <div class="overview-value">${escapeHtml(c.value)}</div>
              </article>
            `
          )
          .join("")}
      </div>

      <div class="analytics-charts-grid">
        <article class="chart-card">
          <h2 class="chart-card-title">Distribution by Category</h2>
          ${renderDistributionBars(categoryEntries, totalItems)}
        </article>

        <article class="chart-card">
          <h2 class="chart-card-title">Distribution by Colour</h2>
          ${renderDistributionBars(colorEntries, totalItems)}
        </article>

        <article class="chart-card">
          <h2 class="chart-card-title">Seasonal Distribution</h2>
          ${renderDistributionBars(seasonEntries, totalItems)}
        </article>
      </div>
    `;
  }

  /* ========================================================================
     14. MODALS
     ======================================================================== */
  function openModal(modalEl) {
    if (!dom.modalBackdrop || !modalEl) return;
    dom.modals.forEach((m) => {
      m.hidden = m !== modalEl;
    });
    dom.modalBackdrop.hidden = false;
  }

  function closeAllModals() {
    if (!dom.modalBackdrop) return;
    dom.modalBackdrop.hidden = true;
    dom.modals.forEach((m) => {
      m.hidden = true;
    });
    state.confirmCallback = null;
  }

  function updateItemPhotoPreview(previewSrc) {
    state.itemFormPhotoDataUrl = previewSrc || "";
    if (previewSrc) {
      dom.itemImagePreviewImg.src = previewSrc;
      dom.itemImagePreviewImg.hidden = false;
      dom.itemImagePlaceholder.hidden = true;
      dom.selectPhotoBtn.textContent = "Replace Photo";
      dom.removePhotoBtn.hidden = false;
    } else {
      dom.itemImagePreviewImg.removeAttribute("src");
      dom.itemImagePreviewImg.hidden = true;
      dom.itemImagePlaceholder.hidden = false;
      dom.selectPhotoBtn.textContent = "Choose Photo";
      dom.removePhotoBtn.hidden = true;
    }
  }

  function openItemFormModal(itemId = null) {
    const existing = itemId ? getItemById(itemId) : null;
    dom.itemNameError.hidden = true;
    dom.itemCategoryError.hidden = true;
    dom.itemFormError.hidden = true;
    dom.itemPhotoInput.value = "";
    state.itemFormSelectedFile = null;
    state.itemFormImageRemoved = false;

    if (existing) {
      dom.itemFormModalTitle.textContent = "Edit Clothing Item";
      dom.itemFormId.value = existing.id;
      dom.itemNameInput.value = existing.name || "";
      dom.itemCategoryInput.value = existing.category || "";
      dom.itemSeasonInput.value = existing.season || "All Season";
      dom.itemColorInput.value = existing.color || "";
      dom.itemImageUrlInput.value = existing.imageUrl || "";
      dom.itemFavoriteInput.checked = Boolean(existing.isFavorite);
      const media = resolveDisplayImage(existing);
      updateItemPhotoPreview(media.src);
    } else {
      dom.itemFormModalTitle.textContent = "Add Clothing Item";
      dom.itemFormId.value = "";
      dom.itemForm.reset();
      dom.itemImageUrlInput.value = "";
      updateItemPhotoPreview("");
    }

    openModal(dom.itemFormModal);
    dom.itemNameInput.focus();
  }

  async function openItemDetailModal(itemId) {
    let item = getItemById(itemId);
    if (!item) return;

    try {
      const fresh = await ApiBridge.getClothingById(itemId);
      if (fresh) {
        item = fresh;
      }
    } catch (_err) {
      // Fallback to currently loaded item if detail refresh fails
    }

    const fav = Boolean(item.isFavorite);
    dom.itemDetailTitle.textContent = item.name;
    dom.itemDetailBody.innerHTML = `
      <div class="detail-split">
        <div class="detail-media">${renderItemMediaHtml(item)}</div>
        <div>
          <span class="garment-category">${escapeHtml(item.category)}</span>
          <h3 class="section-title" style="margin-top:4px;">${escapeHtml(item.name)}</h3>
          <div class="detail-meta-list">
            <div class="detail-meta-item">
              <span>Colour</span>
              <strong>${escapeHtml(item.color || "Unspecified")}</strong>
            </div>
            <div class="detail-meta-item">
              <span>Season</span>
              <strong>${escapeHtml(item.season || "All Season")}</strong>
            </div>
            <div class="detail-meta-item">
              <span>Favorite</span>
              <strong>${fav ? "Yes" : "No"}</strong>
            </div>
            <div class="detail-meta-item">
              <span>Image Reference</span>
              <strong>${escapeHtml(item.imageUrl || "None")}</strong>
            </div>
          </div>
          <div class="studio-actions-row">
            <button type="button" class="btn-secondary btn-sm" data-toggle-fav-item="${escapeHtml(item.id)}" data-refresh-detail="${escapeHtml(item.id)}">
              ${fav ? "Remove Favorite" : "Add to Favorites"}
            </button>
            <button type="button" class="btn-secondary btn-sm" data-edit-item="${escapeHtml(item.id)}">Edit</button>
            <button type="button" class="btn-danger btn-sm" data-delete-item="${escapeHtml(item.id)}">Delete</button>
          </div>
        </div>
      </div>
    `;
    attachImageFallbacks(dom.itemDetailBody);
    openModal(dom.itemDetailModal);
  }

  async function openOutfitDetailModal(outfitId) {
    let outfit = getOutfitById(outfitId);
    if (!outfit) return;

    try {
      const fresh = await ApiBridge.getOutfitById(outfitId);
      if (fresh) {
        outfit = normalizeOutfit(fresh);
      }
    } catch (_err) {
      // Fallback to cached outfit
    }

    const pieces = Array.isArray(outfit.items) && outfit.items.length
      ? outfit.items
      : outfit.itemIds.map(getItemById).filter(Boolean);

    dom.outfitDetailTitle.textContent = outfit.name;
    dom.outfitDetailBody.innerHTML = `
      <p class="lookbook-meta" style="margin-top:0;">
        ${escapeHtml([outfit.occasion, outfit.season].filter(Boolean).join(" · "))}
      </p>
      <div class="modal-pieces-grid">
        ${
          pieces.length
            ? pieces.map((item) => createGarmentCardHtml(item, { showManageActions: false })).join("")
            : `<p class="empty-state-text">No clothing pieces remain in this outfit.</p>`
        }
      </div>
      <div class="studio-actions-row" style="margin-top:22px;">
        <button type="button" class="btn-secondary btn-sm" data-toggle-fav-outfit="${escapeHtml(outfit.id)}" data-refresh-outfit-detail="${escapeHtml(outfit.id)}">
          ${outfit.isFavorite ? "Remove Favorite" : "Add to Favorites"}
        </button>
        <button type="button" class="btn-secondary btn-sm" data-edit-outfit="${escapeHtml(outfit.id)}">Edit in Studio</button>
        <button type="button" class="btn-danger btn-sm" data-delete-outfit="${escapeHtml(outfit.id)}">Delete Outfit</button>
      </div>
    `;
    attachImageFallbacks(dom.outfitDetailBody);
    openModal(dom.outfitDetailModal);
  }

  function openMoodboardFormModal(boardId = null) {
    const existing = boardId ? getMoodboardById(boardId) : null;
    dom.moodboardNameError.hidden = true;

    if (existing) {
      dom.moodboardFormTitle.textContent = "Edit Moodboard";
      dom.moodboardFormId.value = existing.id;
      dom.moodboardNameInput.value = existing.name;
      dom.moodboardDescInput.value = existing.description || "";
    } else {
      dom.moodboardFormTitle.textContent = "Create Moodboard";
      dom.moodboardFormId.value = "";
      dom.moodboardForm.reset();
    }

    openModal(dom.moodboardFormModal);
    dom.moodboardNameInput.focus();
  }

  async function openMoodboardDetailModal(boardId) {
    let board = getMoodboardById(boardId);
    if (!board) return;

    try {
      const fresh = await ApiBridge.getMoodboardById(boardId);
      if (fresh) {
        board = normalizeMoodboard(fresh);
      }
    } catch (_err) {
      // Fallback to cached moodboard
    }

    state.activeMoodboardId = board.id;

    const clothingItems = board.clothingIds.map(getItemById).filter(Boolean);
    const outfits = board.outfitIds.map(getOutfitById).filter(Boolean);

    const availableClothing = state.clothing.filter((c) => !board.clothingIds.includes(String(c.id)));
    const availableOutfits = state.outfits.filter((o) => !board.outfitIds.includes(String(o.id)));

    let pickerHtml = "";
    if (state.moodboardPickerMode === "clothing") {
      pickerHtml = `
        <div class="picker-panel">
          <div class="section-header" style="margin-bottom:8px;">
            <strong>Add Clothing to Board</strong>
            <button type="button" class="btn-text-link btn-sm" data-mb-picker="close">Close</button>
          </div>
          ${
            availableClothing.length
              ? `<div class="picker-grid">
                  ${availableClothing
                    .map(
                      (c) => `
                        <button type="button" class="picker-item-btn" data-mb-add-clothing="${escapeHtml(c.id)}">
                          <span>+ ${escapeHtml(c.name)}</span>
                        </button>
                      `
                    )
                    .join("")}
                </div>`
              : `<p class="empty-state-text">No additional clothing items available.</p>`
          }
        </div>
      `;
    } else if (state.moodboardPickerMode === "outfits") {
      pickerHtml = `
        <div class="picker-panel">
          <div class="section-header" style="margin-bottom:8px;">
            <strong>Add Saved Outfits to Board</strong>
            <button type="button" class="btn-text-link btn-sm" data-mb-picker="close">Close</button>
          </div>
          ${
            availableOutfits.length
              ? `<div class="picker-grid">
                  ${availableOutfits
                    .map(
                      (o) => `
                        <button type="button" class="picker-item-btn" data-mb-add-outfit="${escapeHtml(o.id)}">
                          <span>+ ${escapeHtml(o.name)}</span>
                        </button>
                      `
                    )
                    .join("")}
                </div>`
              : `<p class="empty-state-text">No additional saved outfits available.</p>`
          }
        </div>
      `;
    }

    dom.moodboardDetailTitle.textContent = board.name;
    dom.moodboardDetailBody.innerHTML = `
      <p class="page-subtitle" style="margin-top:0;">${escapeHtml(board.description || "No description added.")}</p>

      <div class="studio-actions-row" style="margin:16px 0 20px;">
        <button type="button" class="btn-secondary btn-sm" data-mb-picker="clothing">+ Add Clothing</button>
        <button type="button" class="btn-secondary btn-sm" data-mb-picker="outfits">+ Add Saved Outfits</button>
        <button type="button" class="btn-secondary btn-sm" data-edit-moodboard="${escapeHtml(board.id)}">Edit Board</button>
        <button type="button" class="btn-danger btn-sm" data-delete-moodboard="${escapeHtml(board.id)}">Delete Board</button>
      </div>

      ${pickerHtml}

      <div style="margin-top:22px;">
        <h3 class="studio-panel-title" style="font-size:1.25rem;">Included Clothing (${clothingItems.length})</h3>
        <div class="modal-pieces-grid">
          ${
            clothingItems.length
              ? clothingItems
                  .map(
                    (c) => `
                      <div class="garment-card">
                        <div class="garment-media">
                          <button type="button" class="icon-action-btn favorite-btn" data-mb-remove-clothing="${escapeHtml(c.id)}" title="Remove from moodboard" aria-label="Remove ${escapeHtml(c.name)}">&times;</button>
                          ${renderItemMediaHtml(c)}
                        </div>
                        <div class="garment-info">
                          <span class="garment-category">${escapeHtml(c.category)}</span>
                          <h4 class="garment-name">${escapeHtml(c.name)}</h4>
                        </div>
                      </div>
                    `
                  )
                  .join("")
              : `<p class="empty-state-text">No clothing pieces added yet.</p>`
          }
        </div>
      </div>

      <div style="margin-top:24px;">
        <h3 class="studio-panel-title" style="font-size:1.25rem;">Included Outfits (${outfits.length})</h3>
        <div class="modal-pieces-grid">
          ${
            outfits.length
              ? outfits
                  .map(
                    (o) => `
                      <div class="lookbook-card" style="margin-bottom:0;">
                        <div style="position:relative;">
                          <button type="button" class="icon-action-btn favorite-btn" data-mb-remove-outfit="${escapeHtml(o.id)}" title="Remove outfit from moodboard" aria-label="Remove ${escapeHtml(o.name)}">&times;</button>
                          ${buildOutfitCollageHtml(o, 2)}
                        </div>
                        <div class="lookbook-body">
                          <h4 class="lookbook-title">${escapeHtml(o.name)}</h4>
                          <p class="lookbook-meta">${escapeHtml(o.occasion)}</p>
                        </div>
                      </div>
                    `
                  )
                  .join("")
              : `<p class="empty-state-text">No saved outfits added yet.</p>`
          }
        </div>
      </div>
    `;

    attachImageFallbacks(dom.moodboardDetailBody);
    openModal(dom.moodboardDetailModal);
  }

  function openConfirmModal(title, message, onConfirm) {
    dom.confirmModalTitle.textContent = title;
    dom.confirmModalMessage.textContent = message;
    state.confirmCallback = onConfirm;
    openModal(dom.confirmModal);
  }

  /* ========================================================================
     15. STATE MUTATIONS & CRUD ACTIONS
     ======================================================================== */
  function refreshAllViews() {
    renderDashboard();
    renderWardrobe();
    renderOutfitStudio();
    renderLookBook();
    renderFavorites();
    renderMoodboards();
    renderAnalytics();
  }

  async function toggleFavoriteItem(itemId, refreshDetailId = null) {
    try {
      const updated = await ApiBridge.toggleClothingFavorite(itemId);
      await loadClothingData();
      if (refreshDetailId) {
        openItemDetailModal(refreshDetailId);
      }
      showToast(
        updated.isFavorite
          ? `Added "${updated.name}" to Favorites.`
          : `Removed "${updated.name}" from Favorites.`
      );
    } catch (err) {
      showToast(err.message || "Could not update favorite status.");
    }
  }

  async function toggleFavoriteOutfit(outfitId, refreshDetailId = null) {
    try {
      const updated = await ApiBridge.toggleOutfitFavorite(outfitId);
      await loadOutfitsData();
      if (refreshDetailId) {
        openOutfitDetailModal(refreshDetailId);
      }
      showToast(updated.isFavorite ? `Added "${updated.name}" to Favorites.` : `Removed "${updated.name}" from Favorites.`);
    } catch (err) {
      showToast(err.message || "Could not update outfit favorite.");
    }
  }

  async function deleteClothingItem(itemId) {
    const item = getItemById(itemId);
    try {
      await ApiBridge.deleteClothing(itemId);
      const key = String(itemId);
      state.studio.selectedIds = state.studio.selectedIds.filter((id) => String(id) !== key);
      state.outfits.forEach((o) => {
        o.itemIds = o.itemIds.filter((id) => String(id) !== key);
      });
      state.moodboards.forEach((m) => {
        m.clothingIds = m.clothingIds.filter((id) => String(id) !== key);
      });
      closeAllModals();
      await loadClothingData();
      showToast(item ? `Removed "${item.name}" from My Wardrobe.` : "Clothing item deleted.");
    } catch (err) {
      closeAllModals();
      showToast(err.message || "Failed to delete clothing item.");
    }
  }

  async function deleteOutfit(outfitId) {
    const outfit = getOutfitById(outfitId);
    try {
      await ApiBridge.deleteOutfit(outfitId);
      const key = String(outfitId);
      state.moodboards.forEach((m) => {
        m.outfitIds = m.outfitIds.filter((id) => String(id) !== key);
      });
      if (String(state.studio.editingOutfitId) === key) {
        state.studio.editingOutfitId = null;
        state.studio.selectedIds = [];
        state.studio.name = "";
      }
      closeAllModals();
      await loadOutfitsData();
      showToast(outfit ? `Deleted "${outfit.name}" from LookBook.` : "Outfit deleted.");
    } catch (err) {
      closeAllModals();
      showToast(err.message || "Failed to delete outfit.");
    }
  }

  async function updateMoodboardAssociations(board, clothingIds, outfitIds) {
    try {
      await ApiBridge.updateMoodboard(board.id, {
        name: board.name,
        description: board.description || null,
        clothingIds: clothingIds.map((id) => Number(id)),
        outfitIds: outfitIds.map((id) => Number(id))
      });
      await loadMoodboardsData();
      await openMoodboardDetailModal(board.id);
    } catch (err) {
      showToast(err.message || "Could not update moodboard items.");
    }
  }

  async function deleteMoodboard(boardId) {
    const board = getMoodboardById(boardId);
    try {
      await ApiBridge.deleteMoodboard(boardId);
      state.activeMoodboardId = null;
      closeAllModals();
      await loadMoodboardsData();
      showToast(board ? `Deleted "${board.name}".` : "Moodboard deleted.");
    } catch (err) {
      closeAllModals();
      showToast(err.message || "Failed to delete moodboard.");
    }
  }

  /* ========================================================================
     16. NAVIGATION & SIDEBAR DRAWER
     ======================================================================== */
  function setActiveView(viewId, updateHash = true) {
    const resolved = VIEW_LABELS[viewId] ? viewId : "dashboard";
    state.activeView = resolved;

    dom.navItems.forEach((btn) => {
      const isCurrent = btn.dataset.view === resolved;
      btn.classList.toggle("is-active", isCurrent);
      if (isCurrent) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });

    dom.viewSections.forEach((section) => {
      const matches = section.dataset.section === resolved;
      section.hidden = !matches;
      section.classList.toggle("is-active", matches);
    });

    if (dom.topbarTitle) {
      dom.topbarTitle.textContent = VIEW_LABELS[resolved];
    }

    if (updateHash && window.location.hash !== `#${resolved}`) {
      window.history.replaceState(null, "", `#${resolved}`);
    }

    closeMobileSidebar();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function openMobileSidebar() {
    if (!dom.sidebar || !dom.sidebarBackdrop) return;
    dom.sidebar.classList.add("is-open");
    dom.sidebarBackdrop.classList.add("is-visible");
    if (dom.menuToggleBtn) dom.menuToggleBtn.setAttribute("aria-expanded", "true");
  }

  function closeMobileSidebar() {
    if (!dom.sidebar || !dom.sidebarBackdrop) return;
    dom.sidebar.classList.remove("is-open");
    dom.sidebarBackdrop.classList.remove("is-visible");
    if (dom.menuToggleBtn) dom.menuToggleBtn.setAttribute("aria-expanded", "false");
  }

  /* ========================================================================
     17. EVENT BINDINGS
     ======================================================================== */
  function bindEvents() {
    dom.navItems.forEach((btn) => {
      btn.addEventListener("click", () => setActiveView(btn.dataset.view));
    });

    if (dom.menuToggleBtn) dom.menuToggleBtn.addEventListener("click", openMobileSidebar);
    if (dom.sidebarCloseBtn) dom.sidebarCloseBtn.addEventListener("click", closeMobileSidebar);
    if (dom.sidebarBackdrop) dom.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    if (dom.openAddItemBtn) {
      dom.openAddItemBtn.addEventListener("click", () => openItemFormModal());
    }

    if (dom.openCreateMoodboardBtn) {
      dom.openCreateMoodboardBtn.addEventListener("click", () => openMoodboardFormModal());
    }

    if (dom.wardrobeSearchInput) {
      dom.wardrobeSearchInput.addEventListener("input", (e) => {
        state.wardrobeFilters.search = e.target.value;
        if (state.searchDebounceTimer) window.clearTimeout(state.searchDebounceTimer);
        state.searchDebounceTimer = window.setTimeout(() => {
          loadFilteredWardrobe();
        }, 220);
      });
    }

    if (dom.wardrobeColorFilter) {
      dom.wardrobeColorFilter.addEventListener("change", (e) => {
        state.wardrobeFilters.color = e.target.value;
        loadFilteredWardrobe();
      });
    }

    if (dom.wardrobeSeasonFilter) {
      dom.wardrobeSeasonFilter.addEventListener("change", (e) => {
        state.wardrobeFilters.season = e.target.value;
        loadFilteredWardrobe();
      });
    }

    // FileReader used only for immediate form preview; actual upload occurs on save
    if (dom.selectPhotoBtn && dom.itemPhotoInput) {
      dom.selectPhotoBtn.addEventListener("click", () => dom.itemPhotoInput.click());
      dom.itemPhotoInput.addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        dom.itemFormError.hidden = true;
        const allowedTypes = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
        if (!allowedTypes.has((file.type || "").toLowerCase())) {
          dom.itemPhotoInput.value = "";
          state.itemFormSelectedFile = null;
          dom.itemFormError.textContent = "Please choose a JPEG, PNG, or WebP image.";
          dom.itemFormError.hidden = false;
          return;
        }
        if (file.size > 5 * 1024 * 1024) {
          dom.itemPhotoInput.value = "";
          state.itemFormSelectedFile = null;
          dom.itemFormError.textContent = "Image must be 5 MB or smaller.";
          dom.itemFormError.hidden = false;
          return;
        }

        state.itemFormSelectedFile = file;
        state.itemFormImageRemoved = false;

        const reader = new FileReader();
        reader.onload = () => {
          updateItemPhotoPreview(String(reader.result || ""));
        };
        reader.readAsDataURL(file);
      });
    }

    if (dom.itemImageUrlInput) {
      dom.itemImageUrlInput.addEventListener("input", (e) => {
        const val = e.target.value.trim();
        state.itemFormSelectedFile = null;
        state.itemFormImageRemoved = !val;
        updateItemPhotoPreview(val);
      });
    }

    if (dom.removePhotoBtn) {
      dom.removePhotoBtn.addEventListener("click", () => {
        dom.itemPhotoInput.value = "";
        dom.itemImageUrlInput.value = "";
        state.itemFormSelectedFile = null;
        state.itemFormImageRemoved = true;
        updateItemPhotoPreview("");
      });
    }

    // Add / Edit Clothing Item Form Submit -> POST or PUT /api/clothing, then multipart upload if file selected
    if (dom.itemForm) {
      dom.itemForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (state.itemFormSubmitting) return;

        const name = dom.itemNameInput.value.trim();
        const category = dom.itemCategoryInput.value.trim();
        const imageUrl = dom.itemImageUrlInput.value.trim();

        dom.itemNameError.hidden = true;
        dom.itemCategoryError.hidden = true;
        dom.itemFormError.hidden = true;

        let valid = true;
        if (!name) {
          dom.itemNameError.textContent = "Please enter an item name.";
          dom.itemNameError.hidden = false;
          valid = false;
        }
        if (!category) {
          dom.itemCategoryError.textContent = "Please select a category.";
          dom.itemCategoryError.hidden = false;
          valid = false;
        }
        if (!valid) return;

        const id = dom.itemFormId.value;
        const resolvedImageUrl = id
          ? (state.itemFormImageRemoved && !imageUrl ? "" : (imageUrl || null))
          : (imageUrl || null);

        const payload = {
          name,
          category,
          color: dom.itemColorInput.value.trim() || null,
          season: dom.itemSeasonInput.value || "All Season",
          imageUrl: resolvedImageUrl,
          isFavorite: dom.itemFavoriteInput.checked
        };

        state.itemFormSubmitting = true;
        if (dom.saveItemSubmitBtn) {
          dom.saveItemSubmitBtn.disabled = true;
          dom.saveItemSubmitBtn.textContent = "Saving...";
        }

        let createdOrUpdated = null;
        try {
          createdOrUpdated = id
            ? await ApiBridge.updateClothing(id, payload)
            : await ApiBridge.createClothing(payload);

          let finalItem = createdOrUpdated;
          if (state.itemFormSelectedFile) {
            finalItem = await ApiBridge.uploadClothingImage(createdOrUpdated.id, state.itemFormSelectedFile);
          }

          state.itemFormSelectedFile = null;
          state.itemFormImageRemoved = false;
          closeAllModals();
          await loadClothingData();
          showToast(id ? `Updated "${finalItem.name}".` : `Added "${finalItem.name}" to My Wardrobe.`);
        } catch (err) {
          if (createdOrUpdated && !id) {
            dom.itemFormId.value = createdOrUpdated.id;
            await loadClothingData();
          }
          if (err.fields && err.fields.name) {
            dom.itemNameError.textContent = err.fields.name;
            dom.itemNameError.hidden = false;
          } else if (err.fields && err.fields.category) {
            dom.itemCategoryError.textContent = err.fields.category;
            dom.itemCategoryError.hidden = false;
          } else {
            dom.itemFormError.textContent = err.message || "Could not save clothing item.";
            dom.itemFormError.hidden = false;
          }
        } finally {
          state.itemFormSubmitting = false;
          if (dom.saveItemSubmitBtn) {
            dom.saveItemSubmitBtn.disabled = false;
            dom.saveItemSubmitBtn.textContent = "Save Item";
          }
        }
      });
    }

    // Moodboard Form Submit -> POST or PUT /api/moodboards
    if (dom.moodboardForm) {
      dom.moodboardForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = dom.moodboardNameInput.value.trim();
        dom.moodboardNameError.hidden = true;

        if (!name) {
          dom.moodboardNameError.textContent = "Please enter a moodboard name.";
          dom.moodboardNameError.hidden = false;
          return;
        }

        const id = dom.moodboardFormId.value;
        const description = dom.moodboardDescInput.value.trim();
        const existing = id ? getMoodboardById(id) : null;
        const payload = {
          name,
          description: description || null,
          clothingIds: existing ? existing.clothingIds.map((cid) => Number(cid)) : [],
          outfitIds: existing ? existing.outfitIds.map((oid) => Number(oid)) : []
        };

        try {
          const saved = id
            ? await ApiBridge.updateMoodboard(id, payload)
            : await ApiBridge.createMoodboard(payload);
          closeAllModals();
          await loadMoodboardsData();
          showToast(id ? `Updated "${saved.name}".` : `Created moodboard "${saved.name}".`);
        } catch (err) {
          dom.moodboardNameError.textContent = err.message || "Could not save moodboard.";
          dom.moodboardNameError.hidden = false;
        }
      });
    }

    if (dom.confirmModalActionBtn) {
      dom.confirmModalActionBtn.addEventListener("click", () => {
        if (typeof state.confirmCallback === "function") {
          state.confirmCallback();
        }
      });
    }

    if (dom.modalBackdrop) {
      dom.modalBackdrop.addEventListener("click", (e) => {
        if (e.target === dom.modalBackdrop) closeAllModals();
      });
    }

    // Delegated Clicks
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-close-modal]")) {
        closeAllModals();
        return;
      }

      const brandLink = e.target.closest("[data-nav]");
      if (brandLink) {
        e.preventDefault();
        setActiveView(brandLink.dataset.nav);
        return;
      }

      const navTarget = e.target.closest("[data-nav-target]");
      if (navTarget) {
        setActiveView(navTarget.dataset.navTarget);
        return;
      }

      if (e.target.closest("#retryWardrobeLoadBtn") || e.target.closest("#retryDashboardLoadBtn")) {
        loadClothingData({ showLoading: true });
        return;
      }

      const wardrobeCat = e.target.closest("[data-wardrobe-cat]");
      if (wardrobeCat) {
        state.wardrobeFilters.category = wardrobeCat.dataset.wardrobeCat;
        renderWardrobeFilterControls();
        loadFilteredWardrobe();
        return;
      }

      if (e.target.closest("#emptyAddFirstItemBtn")) {
        openItemFormModal();
        return;
      }

      if (e.target.closest("#resetWardrobeFiltersBtn")) {
        state.wardrobeFilters = { category: "All", color: "All", season: "All", search: "" };
        if (dom.wardrobeSearchInput) dom.wardrobeSearchInput.value = "";
        renderWardrobeFilterControls();
        loadFilteredWardrobe();
        return;
      }

      const favItemBtn = e.target.closest("[data-toggle-fav-item]");
      if (favItemBtn) {
        toggleFavoriteItem(favItemBtn.dataset.toggleFavItem, favItemBtn.dataset.refreshDetail || null);
        return;
      }

      const favOutfitBtn = e.target.closest("[data-toggle-fav-outfit]");
      if (favOutfitBtn) {
        toggleFavoriteOutfit(favOutfitBtn.dataset.toggleFavOutfit, favOutfitBtn.dataset.refreshOutfitDetail || null);
        return;
      }

      const viewItemBtn = e.target.closest("[data-view-item]");
      if (viewItemBtn) {
        openItemDetailModal(viewItemBtn.dataset.viewItem);
        return;
      }

      const editItemBtn = e.target.closest("[data-edit-item]");
      if (editItemBtn) {
        openItemFormModal(editItemBtn.dataset.editItem);
        return;
      }

      const deleteItemBtn = e.target.closest("[data-delete-item]");
      if (deleteItemBtn) {
        const item = getItemById(deleteItemBtn.dataset.deleteItem);
        if (item) {
          openConfirmModal(
            "Delete Clothing Item",
            `Are you sure you want to delete "${item.name}"?`,
            () => deleteClothingItem(item.id)
          );
        }
        return;
      }

      // Studio actions
      const studioCat = e.target.closest("[data-studio-cat]");
      if (studioCat) {
        state.studio.category = studioCat.dataset.studioCat;
        renderOutfitStudio();
        return;
      }

      const studioToggle = e.target.closest("[data-studio-toggle]");
      if (studioToggle) {
        const id = String(studioToggle.dataset.studioToggle);
        if (state.studio.selectedIds.includes(id)) {
          state.studio.selectedIds = state.studio.selectedIds.filter((i) => i !== id);
        } else {
          state.studio.selectedIds.push(id);
        }
        renderOutfitStudio();
        return;
      }

      const studioRemove = e.target.closest("[data-studio-remove]");
      if (studioRemove) {
        const removeId = String(studioRemove.dataset.studioRemove);
        state.studio.selectedIds = state.studio.selectedIds.filter((i) => i !== removeId);
        renderOutfitStudio();
        return;
      }

      if (e.target.closest("#studioClearBtn")) {
        state.studio.editingOutfitId = null;
        state.studio.selectedIds = [];
        state.studio.name = "";
        renderOutfitStudio();
        return;
      }

      if (e.target.closest("#studioCancelBtn")) {
        state.studio.editingOutfitId = null;
        state.studio.selectedIds = [];
        state.studio.name = "";
        renderOutfitStudio();
        setActiveView("lookbook");
        return;
      }

      const editOutfitBtn = e.target.closest("[data-edit-outfit]");
      if (editOutfitBtn) {
        const outfit = getOutfitById(editOutfitBtn.dataset.editOutfit);
        if (outfit) {
          state.studio.editingOutfitId = outfit.id;
          state.studio.name = outfit.name || "";
          state.studio.occasion = outfit.occasion || "Casual";
          state.studio.season = outfit.season || "All Season";
          state.studio.selectedIds = outfit.itemIds.map(String);
          closeAllModals();
          renderOutfitStudio();
          setActiveView("outfit-studio");
        }
        return;
      }

      // LookBook actions
      const viewOutfitBtn = e.target.closest("[data-view-outfit]");
      if (viewOutfitBtn) {
        openOutfitDetailModal(viewOutfitBtn.dataset.viewOutfit);
        return;
      }

      const deleteOutfitBtn = e.target.closest("[data-delete-outfit]");
      if (deleteOutfitBtn) {
        const outfit = getOutfitById(deleteOutfitBtn.dataset.deleteOutfit);
        if (outfit) {
          openConfirmModal(
            "Delete Outfit",
            `Are you sure you want to delete "${outfit.name}" from your LookBook?`,
            () => deleteOutfit(outfit.id)
          );
        }
        return;
      }

      // Favorites tabs
      const favTab = e.target.closest("[data-fav-tab]");
      if (favTab) {
        state.favoritesTab = favTab.dataset.favTab;
        renderFavorites();
        return;
      }

      // Moodboard actions
      if (e.target.closest("#emptyCreateMoodboardBtn")) {
        openMoodboardFormModal();
        return;
      }

      const openBoard = e.target.closest("[data-open-moodboard]");
      if (openBoard) {
        state.moodboardPickerMode = null;
        openMoodboardDetailModal(openBoard.dataset.openMoodboard);
        return;
      }

      const editBoard = e.target.closest("[data-edit-moodboard]");
      if (editBoard) {
        openMoodboardFormModal(editBoard.dataset.editMoodboard);
        return;
      }

      const deleteBoard = e.target.closest("[data-delete-moodboard]");
      if (deleteBoard) {
        const board = getMoodboardById(deleteBoard.dataset.deleteMoodboard);
        if (board) {
          openConfirmModal(
            "Delete Moodboard",
            `Are you sure you want to delete "${board.name}"?`,
            () => deleteMoodboard(board.id)
          );
        }
        return;
      }

      const pickerBtn = e.target.closest("[data-mb-picker]");
      if (pickerBtn && state.activeMoodboardId) {
        const mode = pickerBtn.dataset.mbPicker;
        state.moodboardPickerMode = mode === "close" ? null : mode;
        openMoodboardDetailModal(state.activeMoodboardId);
        return;
      }

      const addMbClothing = e.target.closest("[data-mb-add-clothing]");
      if (addMbClothing && state.activeMoodboardId) {
        const board = getMoodboardById(state.activeMoodboardId);
        const cid = String(addMbClothing.dataset.mbAddClothing);
        if (board && !board.clothingIds.includes(cid)) {
          updateMoodboardAssociations(board, [...board.clothingIds, cid], board.outfitIds);
        }
        return;
      }

      const addMbOutfit = e.target.closest("[data-mb-add-outfit]");
      if (addMbOutfit && state.activeMoodboardId) {
        const board = getMoodboardById(state.activeMoodboardId);
        const oid = String(addMbOutfit.dataset.mbAddOutfit);
        if (board && !board.outfitIds.includes(oid)) {
          updateMoodboardAssociations(board, board.clothingIds, [...board.outfitIds, oid]);
        }
        return;
      }

      const removeMbClothing = e.target.closest("[data-mb-remove-clothing]");
      if (removeMbClothing && state.activeMoodboardId) {
        const board = getMoodboardById(state.activeMoodboardId);
        const cid = String(removeMbClothing.dataset.mbRemoveClothing);
        if (board) {
          updateMoodboardAssociations(
            board,
            board.clothingIds.filter((id) => id !== cid),
            board.outfitIds
          );
        }
        return;
      }

      const removeMbOutfit = e.target.closest("[data-mb-remove-outfit]");
      if (removeMbOutfit && state.activeMoodboardId) {
        const board = getMoodboardById(state.activeMoodboardId);
        const oid = String(removeMbOutfit.dataset.mbRemoveOutfit);
        if (board) {
          updateMoodboardAssociations(
            board,
            board.clothingIds,
            board.outfitIds.filter((id) => id !== oid)
          );
        }
      }
    });

    // Studio form input sync & save
    document.addEventListener("input", (e) => {
      if (e.target && e.target.id === "studioOutfitName") {
        state.studio.name = e.target.value;
      }
    });

    document.addEventListener("change", (e) => {
      if (e.target && e.target.id === "studioOccasionSelect") {
        state.studio.occasion = e.target.value;
      } else if (e.target && e.target.id === "studioSeasonSelect") {
        state.studio.season = e.target.value;
      }
    });

    document.addEventListener("submit", async (e) => {
      if (e.target && e.target.id === "studioOutfitForm") {
        e.preventDefault();
        if (state.studio.submitting) return;

        const errorEl = document.getElementById("studioOutfitError");
        const saveBtn = document.getElementById("studioSaveBtn");
        const name = state.studio.name.trim();

        if (errorEl) errorEl.hidden = true;

        if (!state.studio.selectedIds.length) {
          if (errorEl) {
            errorEl.textContent = "Please select at least one clothing piece.";
            errorEl.hidden = false;
          }
          return;
        }
        if (!name) {
          if (errorEl) {
            errorEl.textContent = "Please enter a name for this outfit.";
            errorEl.hidden = false;
          }
          return;
        }

        const payload = {
          name,
          occasion: state.studio.occasion,
          season: state.studio.season,
          clothingIds: state.studio.selectedIds.map((id) => Number(id))
        };

        state.studio.submitting = true;
        if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.textContent = "Saving...";
        }

        try {
          const editingId = state.studio.editingOutfitId;
          const saved = editingId
            ? await ApiBridge.updateOutfit(editingId, payload)
            : await ApiBridge.createOutfit(payload);

          state.studio.editingOutfitId = null;
          state.studio.selectedIds = [];
          state.studio.name = "";
          await loadOutfitsData();
          showToast(editingId ? `Updated "${saved.name}".` : `Saved "${saved.name}" to LookBook.`);
          setActiveView("lookbook");
        } catch (err) {
          if (errorEl) {
            errorEl.textContent = err.message || "Could not save outfit.";
            errorEl.hidden = false;
          }
        } finally {
          state.studio.submitting = false;
          if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.textContent = state.studio.editingOutfitId ? "Update Outfit" : "Save Outfit";
          }
        }
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeMobileSidebar();
        closeAllModals();
      } else if (e.key === "Enter") {
        const boardCard = e.target.closest("[data-open-moodboard]");
        if (boardCard) {
          state.moodboardPickerMode = null;
          openMoodboardDetailModal(boardCard.dataset.openMoodboard);
        }
      }
    });

    window.addEventListener("hashchange", () => {
      const hashView = window.location.hash.replace("#", "");
      if (hashView) setActiveView(hashView, false);
    });
  }

  /* ========================================================================
     18. INITIALIZATION
     ======================================================================== */
  async function init() {
    refreshAllViews();
    bindEvents();

    const initialHash = window.location.hash.replace("#", "");
    setActiveView(VIEW_LABELS[initialHash] ? initialHash : "dashboard", false);

    const [health] = await Promise.all([
      ApiBridge.checkServiceHealth(),
      loadClothingData({ showLoading: true })
    ]);

    if (dom.serviceStatus) {
      dom.serviceStatus.classList.toggle("is-connected", health.connected);
      const statusText = dom.serviceStatus.querySelector(".status-text");
      if (statusText) statusText.textContent = health.label;
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
