import { invokeRemote } from "@forge/bridge";

/**
 * MATCHDAY OS — Custom UI document workspace.
 *
 * Why Custom UI: Atlassian UI Kit has no file picker, so real
 * document uploads (drag-and-drop, progress, binary files) live
 * here. All data still flows through the same remote backend via
 * invokeRemote — the same /shared/documents endpoints the UI Kit
 * register uses, so permissions, classification checks, versioning
 * and signed download URLs are identical.
 */

const DOCUMENTS = "/shared/documents";
const BOOTSTRAP = "/forge/bootstrap";

const CLASSIFICATIONS = ["public", "internal", "confidential", "restricted"];
const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [
  ".pdf", ".png", ".jpg", ".jpeg", ".gif", ".webp",
  ".txt", ".csv", ".md", ".json",
  ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
  ".mp4", ".mov", ".mp3", ".wav",
];
const ALLOWED_TYPE_PREFIXES = [
  "application/pdf", "image/", "text/", "application/json",
  "application/msword", "application/vnd.", "audio/", "video/",
  "application/octet-stream",
];

const state = {
  clubId: null,
  clubs: [],
  docs: [],
  classFilter: "",
  categoryFilter: "",
  expandedId: null,
  versions: {}, // docId -> { loading, items, error }
  downloadUrls: {}, // docId -> signed URL once fetched
};

// ---------- API helpers (mirror main-ui-kit/api.js) ----------

function idempotencyKey() {
  return `forge-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

async function api(path, { method = "GET", body } = {}) {
  const headers = { accept: "application/json" };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (state.clubId) headers["x-club-id"] = state.clubId;
  if (method === "POST") headers["Idempotency-Key"] = idempotencyKey();

  // invokeRemote JSON.stringifies `body` platform-side before
  // forwarding it, so pass the plain object. Pre-serializing here
  // double-encodes the payload and the backend's strict JSON parser
  // rejects it as a malformed request body.
  const response = await invokeRemote({
    path,
    method,
    headers,
    ...(body !== undefined ? { body } : {}),
  });

  if (!response || response.status < 200 || response.status >= 300) {
    const status = response?.status ?? 0;
    const message =
      response?.body?.error ??
      response?.body?.message ??
      `Request failed${status ? ` (${status})` : ""}`;
    const err = new Error(message);
    err.status = status;
    throw err;
  }
  return response.body;
}

function extractItems(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
}

// ---------- DOM helpers ----------

const alertsEl = document.getElementById("alerts");
const appEl = document.getElementById("app");

function alert(kind, message) {
  const div = document.createElement("div");
  div.className = `alert ${kind}`;
  div.textContent = message;
  alertsEl.appendChild(div);
  if (kind !== "warn") {
    setTimeout(() => div.remove(), 8000);
  }
}

function clearAlerts() {
  alertsEl.innerHTML = "";
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") node.className = value;
    else if (key === "html") node.innerHTML = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (value !== null && value !== undefined) node.setAttribute(key, value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

function formatBytes(size) {
  if (!size && size !== 0) return "";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value) {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString();
}

function safeText(value, max = 80) {
  const s = String(value ?? "");
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

// ---------- File helpers ----------

function validateFile(file) {
  const name = file.name.toLowerCase();
  const ext = name.includes(".") ? name.slice(name.lastIndexOf(".")) : "";
  if (ext && !ALLOWED_EXTENSIONS.includes(ext)) {
    return `File type "${ext}" is not supported. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`;
  }
  const type = (file.type || "").toLowerCase();
  if (type && !ALLOWED_TYPE_PREFIXES.some((p) => type.startsWith(p))) {
    return `Content type "${file.type}" is not supported.`;
  }
  if (file.size === 0) return "File is empty.";
  if (file.size > MAX_BYTES) return "File is too large (8 MiB maximum).";
  return null;
}

/** Read a File as base64, reporting 0-100 read progress. */
function fileToBase64(file, onProgress) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    reader.onload = () => {
      const result = String(reader.result || "");
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}

// ---------- Bootstrap / club selection ----------

async function bootstrap() {
  const context = await api(BOOTSTRAP);
  state.clubs = context.clubs || [];
  const preferred = state.clubs.find((c) => c.clubId === context.activeClubId);
  state.clubId = preferred?.clubId || state.clubs[0]?.clubId || null;
  if (!state.clubId) {
    appEl.innerHTML = "";
    appEl.appendChild(
      el("p", { class: "muted" },
        "Your Atlassian account is verified but has not been assigned to a MATCHDAY OS club."),
    );
    return false;
  }
  return true;
}

// ---------- Rendering ----------

function renderShell() {
  appEl.innerHTML = "";

  // Club picker (only shown when the user belongs to several clubs).
  if (state.clubs.length > 1) {
    const select = el("select", {
      onchange: async (e) => {
        state.clubId = e.target.value;
        await reloadDocs();
      },
    });
    for (const club of state.clubs) {
      const opt = el("option", { value: club.clubId }, safeText(club.name || club.clubId, 40));
      if (club.clubId === state.clubId) opt.selected = true;
      select.appendChild(opt);
    }
    appEl.appendChild(
      el("div", { class: "card" },
        el("div", { class: "row" },
          el("div", { class: "field" },
            el("label", {}, "Active club"), select)))
    );
  }

  appEl.appendChild(renderUploadCard());
  appEl.appendChild(renderListCard());
}

function renderUploadCard() {
  const card = el("div", { class: "card" });
  card.appendChild(el("h2", {}, "Upload document"));

  const dropzone = el("div", { class: "dropzone" });
  const fileInput = el("input", { type: "file", id: "file-input", hidden: true });
  const fileChip = el("div", { class: "file-chip hidden" });
  const progress = el("div", { class: "progress" }, el("div", {}));
  const stage = el("div", { class: "stage" });

  let pickedFile = null;

  function setFile(file) {
    pickedFile = file;
    clearAlerts();
    if (!file) {
      fileChip.classList.add("hidden");
      fileChip.innerHTML = "";
      return;
    }
    const problem = validateFile(file);
    if (problem) {
      alert("error", problem);
      pickedFile = null;
      fileChip.classList.add("hidden");
      return;
    }
    fileChip.classList.remove("hidden");
    fileChip.innerHTML = "";
    fileChip.appendChild(document.createTextNode(`${file.name} — ${formatBytes(file.size)}`));
    const clear = el("button", { class: "link", type: "button", onclick: () => setFile(null) }, "remove");
    fileChip.appendChild(clear);
  }

  dropzone.appendChild(
    el("div", {},
      el("strong", {}, "Drop a file here"),
      document.createTextNode(" or "),
      el("button", {
        type: "button",
        class: "link",
        onclick: () => fileInput.click(),
      }, "browse")),
    el("div", { class: "muted", style: "margin-top:6px" },
      `PDF, images, Office docs, text/CSV/JSON, audio and video up to 8 MiB.`),
  );
  dropzone.addEventListener("click", (e) => {
    if (e.target.tagName !== "BUTTON") fileInput.click();
  });
  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("drag");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("drag"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("drag");
    const file = e.dataTransfer?.files?.[0];
    if (file) setFile(file);
  });
  fileInput.addEventListener("change", () => setFile(fileInput.files?.[0] || null));

  const titleInput = el("input", { type: "text", placeholder: "Document title", id: "up-title" });
  const categoryInput = el("input", { type: "text", placeholder: "Category (optional)", id: "up-category" });
  const classSelect = el("select", { id: "up-classification" });
  for (const c of CLASSIFICATIONS) {
    classSelect.appendChild(el("option", { value: c }, c));
  }
  classSelect.value = "internal";

  const uploadBtn = el("button", { class: "primary", type: "button" }, "Upload");
  uploadBtn.addEventListener("click", async () => {
    clearAlerts();
    const title = titleInput.value.trim();
    if (!title) {
      alert("error", "Document title is required.");
      return;
    }
    if (!pickedFile) {
      alert("error", "Choose a file first.");
      return;
    }
    const problem = validateFile(pickedFile);
    if (problem) {
      alert("error", problem);
      return;
    }
    uploadBtn.disabled = true;
    try {
      progress.classList.add("show");
      progress.classList.remove("indeterminate");
      progress.firstElementChild.style.width = "0%";
      stage.textContent = "Reading file…";

      const dataBase64 = await fileToBase64(pickedFile, (pct) => {
        progress.firstElementChild.style.width = `${pct}%`;
        stage.textContent = `Reading file… ${pct}%`;
      });

      progress.classList.add("indeterminate");
      progress.firstElementChild.style.width = "30%";
      stage.textContent = "Uploading to MATCHDAY OS…";

      await api(`${DOCUMENTS}/upload`, {
        method: "POST",
        body: {
          title,
          fileName: pickedFile.name,
          category: categoryInput.value.trim() || undefined,
          classification: classSelect.value,
          contentType: pickedFile.type || undefined,
          dataBase64,
        },
      });

      progress.firstElementChild.style.width = "100%";
      stage.textContent = "Upload complete.";
      alert("ok", `"${safeText(title, 60)}" uploaded.`);
      setFile(null);
      titleInput.value = "";
      categoryInput.value = "";
      fileInput.value = "";
      await reloadDocs();
    } catch (err) {
      alert("error", err.message || "Upload failed.");
      stage.textContent = "";
      progress.classList.remove("show", "indeterminate");
    } finally {
      uploadBtn.disabled = false;
    }
  });

  card.appendChild(
    dropzone, fileChip, fileInput,
    el("div", { class: "row" },
      el("div", { class: "field" }, el("label", {}, "Title"), titleInput),
      el("div", { class: "field" }, el("label", {}, "Category"), categoryInput),
      el("div", { class: "field", style: "max-width:160px" }, el("label", {}, "Classification"), classSelect),
      el("div", {}, uploadBtn)),
    progress, stage,
  );
  return card;
}

function renderListCard() {
  const card = el("div", { class: "card" });
  card.appendChild(el("h2", {}, "Document register"));

  const classFilter = el("select", {
    onchange: (e) => { state.classFilter = e.target.value; void reloadDocs(); },
  });
  classFilter.appendChild(el("option", { value: "" }, "All classifications"));
  for (const c of CLASSIFICATIONS) {
    classFilter.appendChild(el("option", { value: c }, c));
  }
  classFilter.value = state.classFilter;

  const categoryFilter = el("input", {
    type: "text",
    placeholder: "Filter by category…",
    value: state.categoryFilter,
    oninput: (e) => { state.categoryFilter = e.target.value; },
    onkeydown: (e) => { if (e.key === "Enter") void reloadDocs(); },
  });
  const refreshBtn = el("button", { type: "button", onclick: () => void reloadDocs() }, "Refresh");

  const tableWrap = el("div", { id: "doc-table" });

  card.appendChild(
    el("div", { class: "filters" }, classFilter, categoryFilter, refreshBtn),
    tableWrap,
  );
  return card;
}

async function reloadDocs() {
  const tableWrap = document.getElementById("doc-table");
  if (!tableWrap) return;
  tableWrap.innerHTML = '<p class="muted">Loading…</p>';
  try {
    const params = new URLSearchParams();
    params.set("pageSize", "100");
    if (state.classFilter) params.set("classification", state.classFilter);
    if (state.categoryFilter.trim()) params.set("category", state.categoryFilter.trim());
    const payload = await api(`${DOCUMENTS}?${params.toString()}`);
    state.docs = extractItems(payload);
    renderDocTable(tableWrap);
  } catch (err) {
    tableWrap.innerHTML = "";
    tableWrap.appendChild(el("p", { class: "muted" }, err.message || "Failed to load documents."));
  }
}

function renderDocTable(container) {
  container.innerHTML = "";
  if (state.docs.length === 0) {
    container.appendChild(el("p", { class: "muted" }, "No documents match these filters."));
    return;
  }
  const table = el("table", {},
    el("thead", {},
      el("tr", {},
        el("th", {}, "Document"),
        el("th", {}, "Category"),
        el("th", {}, "Classification"),
        el("th", {}, "Size"),
        el("th", {}, "Version"),
        el("th", {}, "Actions"))),
    el("tbody", {}),
  );
  const tbody = table.querySelector("tbody");
  for (const doc of state.docs) {
    tbody.appendChild(renderDocRow(doc));
    if (state.expandedId === doc.id) {
      tbody.appendChild(renderDocDetailRow(doc));
    }
  }
  container.appendChild(table);
}

function renderDocRow(doc) {
  const tr = el("tr", { class: "doc" });
  const expanded = state.expandedId === doc.id;

  const titleCell = el("td", {},
    el("div", {}, safeText(doc.title, 80) + (doc.version > 1 ? ` (v${doc.version})` : "")),
    el("div", { class: "muted" }, doc.contentType || ""),
  );
  tr.appendChild(titleCell);
  tr.appendChild(el("td", {}, doc.category || "—"));
  tr.appendChild(el("td", {}, el("span", { class: `badge ${doc.classification}` }, doc.classification || "internal")));
  tr.appendChild(el("td", {}, formatBytes(doc.sizeBytes)));
  tr.appendChild(el("td", {}, `v${doc.version ?? 1}`));

  const actions = el("td", {}, el("div", { class: "actions" }));
  const actionsBox = actions.firstElementChild;

  const signedUrl = state.downloadUrls[doc.id];
  if (signedUrl) {
    // Signed URL fetched: render a real link so the browser's
    // popup/gesture rules never get in the way.
    actionsBox.appendChild(el("a", {
      class: "btn-link",
      href: signedUrl,
      target: "_blank",
      rel: "noopener noreferrer",
    }, "Download"));
  } else {
    actionsBox.appendChild(el("button", {
      type: "button",
      onclick: () => void downloadDoc(doc.id),
    }, "Download"));
  }
  actionsBox.appendChild(el("button", {
    type: "button",
    onclick: () => toggleExpand(doc.id),
  }, expanded ? "Hide" : "Manage"));
  tr.appendChild(actions);
  return tr;
}

/** The expandable detail row rendered directly beneath a document row. */
function renderDocDetailRow(doc) {
  return el("tr", { class: "detail-row", "data-for": doc.id },
    el("td", { colspan: "6", style: "background:var(--bg-subtle)" }, renderDocDetail(doc)));
}

/** Toggle the expanded detail panel under a document row. */
async function toggleExpand(docId) {
  if (state.expandedId === docId) {
    state.expandedId = null;
    await reloadDocsPreserveScroll();
    return;
  }
  state.expandedId = docId;
  await reloadDocsPreserveScroll();
  const doc = state.docs.find((d) => d.id === docId);
  if (doc) void loadVersions(docId);
}

async function reloadDocsPreserveScroll() {
  // Re-render without the "Loading…" flash so expansion feels instant.
  const tableWrap = document.getElementById("doc-table");
  if (!tableWrap) return;
  try {
    const params = new URLSearchParams();
    params.set("pageSize", "100");
    if (state.classFilter) params.set("classification", state.classFilter);
    if (state.categoryFilter.trim()) params.set("category", state.categoryFilter.trim());
    const payload = await api(`${DOCUMENTS}?${params.toString()}`);
    state.docs = extractItems(payload);
    renderDocTable(tableWrap);
  } catch (err) {
    alert("error", err.message || "Failed to load documents.");
  }
}

function renderDocDetail(doc) {
  const box = el("div", { class: "versions" });
  box.appendChild(el("div", { class: "muted", style: "margin-bottom:8px" },
    `Version history for "${safeText(doc.title, 60)}"`));

  const versionState = state.versions[doc.id];
  if (!versionState || versionState.loading) {
    box.appendChild(el("p", { class: "muted" }, "Loading versions…"));
  } else if (versionState.error) {
    box.appendChild(el("p", { class: "muted" }, versionState.error));
  } else {
    const ul = el("ul", { style: "padding-left:18px" });
    for (const v of versionState.items) {
      ul.appendChild(el("li", {},
        `v${v.version} · ${formatDate(v.createdAt || v.created_at)}` +
        (v.sizeBytes ? ` · ${formatBytes(v.sizeBytes)}` : "") +
        (v.id === doc.id ? " · current" : ""),
        " ",
        state.downloadUrls[v.id]
          ? el("a", {
              href: state.downloadUrls[v.id],
              target: "_blank",
              rel: "noopener noreferrer",
            }, "download")
          : el("button", {
              type: "button",
              class: "link",
              onclick: () => void downloadDoc(v.id),
            }, "download"),
      ));
    }
    box.appendChild(ul);
  }

  // New-version upload (file picker, same validation as the main form).
  const versionInput = el("input", { type: "file", hidden: true });
  const versionBtn = el("button", { type: "button", onclick: () => versionInput.click() }, "Upload new version");
  const versionStatus = el("div", { class: "stage" });
  versionInput.addEventListener("change", async () => {
    const file = versionInput.files?.[0];
    versionInput.value = "";
    if (!file) return;
    clearAlerts();
    const problem = validateFile(file);
    if (problem) {
      alert("error", problem);
      return;
    }
    versionBtn.disabled = true;
    try {
      versionStatus.textContent = "Reading file…";
      const dataBase64 = await fileToBase64(file, () => {
        versionStatus.textContent = "Reading file…";
      });
      versionStatus.textContent = "Uploading new version…";
      await api(`${DOCUMENTS}/${encodeURIComponent(doc.id)}/versions/upload`, {
        method: "POST",
        body: {
          fileName: file.name,
          contentType: file.type || undefined,
          dataBase64,
        },
      });
      alert("ok", `New version uploaded for "${safeText(doc.title, 50)}".`);
      versionStatus.textContent = "";
      await Promise.all([loadVersions(doc.id), reloadDocsPreserveScroll()]);
    } catch (err) {
      alert("error", err.message || "Version upload failed.");
      versionStatus.textContent = "";
    } finally {
      versionBtn.disabled = false;
    }
  });

  box.appendChild(el("div", { class: "row", style: "margin-top:8px" },
    versionBtn, versionInput, versionStatus));
  return box;
}

async function loadVersions(docId) {
  state.versions[docId] = { loading: true, items: [], error: "" };
  renderExpandedDetail(docId);
  try {
    const payload = await api(`${DOCUMENTS}/${encodeURIComponent(docId)}/versions`);
    state.versions[docId] = { loading: false, items: extractItems(payload), error: "" };
  } catch (err) {
    state.versions[docId] = { loading: false, items: [], error: err.message || "Failed to load versions." };
  }
  renderExpandedDetail(docId);
}

/** Re-render just the expanded document's detail panel in place. */
function renderExpandedDetail(docId) {
  const tableWrap = document.getElementById("doc-table");
  if (!tableWrap || state.expandedId !== docId) return;
  const doc = state.docs.find((d) => d.id === docId);
  if (!doc) return;
  const existing = tableWrap.querySelector(`tr.detail-row[data-for="${CSS.escape(docId)}"]`);
  if (existing) {
    existing.firstElementChild.innerHTML = "";
    existing.firstElementChild.appendChild(renderDocDetail(doc));
  }
}

async function downloadDoc(id) {
  clearAlerts();
  try {
    const res = await api(`${DOCUMENTS}/${encodeURIComponent(id)}/download`);
    const url = res?.data?.url;
    if (!url) {
      alert("error", "No download URL returned.");
      return;
    }
    // Cache the signed URL and re-render so the row shows a real
    // anchor - the URL itself is never displayed as text.
    state.downloadUrls[id] = url;
    const tableWrap = document.getElementById("doc-table");
    if (tableWrap) renderDocTable(tableWrap);
    else if (state.expandedId) renderExpandedDetail(state.expandedId);
  } catch (err) {
    alert("error", err.message || "Download failed.");
  }
}

// ---------- Boot ----------

async function main() {
  try {
    const ok = await bootstrap();
    if (!ok) return;
    renderShell();
    await reloadDocs();
  } catch (err) {
    appEl.innerHTML = "";
    appEl.appendChild(
      el("p", { class: "muted" }, err.message || "Failed to initialise MATCHDAY OS."),
    );
  }
}

void main();
