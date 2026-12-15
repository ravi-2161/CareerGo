import {
  fetchDocumentBytesWithRefresh,
  getDocumentPreview
} from "./services/storage-service.js?v=20261214-12";

const PDF_MODULE_URL = "/vendor/pdf.min.mjs";
const PDF_WORKER_URL = "/vendor/pdf.worker.min.mjs";
const PDF_STANDARD_FONTS_URL = "/vendor/pdf-standard-fonts/";

const ALLOWED_DOCX_TAGS = new Set([
  "H1", "H2", "H3", "H4", "H5", "H6",
  "P", "BR", "HR",
  "STRONG", "B", "EM", "I", "U", "S", "DEL", "SUB", "SUP",
  "UL", "OL", "LI",
  "TABLE", "THEAD", "TBODY", "TFOOT", "TR", "TH", "TD",
  "BLOCKQUOTE", "PRE", "CODE", "SPAN", "DIV", "SECTION", "A"
]);

const SKIP_SUBTREE_TAGS = new Set([
  "SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "FORM",
  "INPUT", "TEXTAREA", "SELECT", "BUTTON", "SVG", "MATH",
  "LINK", "META", "BASE", "NOSCRIPT", "TEMPLATE"
]);

let pdfJsPromise = null;

async function loadPdfJs() {
  if (!pdfJsPromise) {
    pdfJsPromise = import(PDF_MODULE_URL).then((lib) => {
      if (lib?.GlobalWorkerOptions) {
        lib.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL;
      }
      return lib;
    }).catch((err) => {
      pdfJsPromise = null;
      throw err;
    });
  }
  return pdfJsPromise;
}

function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function normalizeFileTypeLabel(record, previewType) {
  const type = String(previewType || "").toLowerCase();
  if (type === "pdf") return "PDF";
  if (type === "docx") return "DOCX";
  if (type === "txt") return "TXT";
  if (type === "image") return "IMAGE";
  const name = String(record?.originalName || record?.original_name || "").toLowerCase();
  if (name.endsWith(".pdf")) return "PDF";
  if (name.endsWith(".docx")) return "DOCX";
  if (name.endsWith(".txt")) return "TXT";
  if (/\.(png|jpe?g|webp|gif)$/.test(name)) return "IMAGE";
  return "FILE";
}

function isSafeLinkHref(rawHref) {
  const value = String(rawHref || "").trim();
  if (!value) return false;
  if (/^(https?:|mailto:)/i.test(value)) {
    return true;
  }
  return false;
}

/**
 * Defense-in-depth client DOM sanitizer for server-rendered DOCX HTML.
 * Builds a clean DocumentFragment using DOMParser with a strict tag and attribute allowlist.
 */
function buildSanitizedDocxFragment(rawHtml) {
  const fragment = document.createDocumentFragment();
  const parser = new DOMParser();
  const parsed = parser.parseFromString(String(rawHtml || ""), "text/html");

  function cloneSafeNode(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      return document.createTextNode(node.nodeValue || "");
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }
    const tag = node.tagName.toUpperCase();
    if (SKIP_SUBTREE_TAGS.has(tag)) {
      return null;
    }

    if (!ALLOWED_DOCX_TAGS.has(tag)) {
      const innerFrag = document.createDocumentFragment();
      for (const child of node.childNodes) {
        const cloned = cloneSafeNode(child);
        if (cloned) innerFrag.appendChild(cloned);
      }
      return innerFrag;
    }

    const safeEl = document.createElement(tag.toLowerCase());
    if (tag === "A") {
      const href = node.getAttribute("href");
      if (isSafeLinkHref(href)) {
        safeEl.setAttribute("href", href.trim());
        safeEl.setAttribute("target", "_blank");
        safeEl.setAttribute("rel", "noopener noreferrer");
      }
    }
    if (tag === "TD" || tag === "TH") {
      const colspan = Number.parseInt(node.getAttribute("colspan") || "", 10);
      const rowspan = Number.parseInt(node.getAttribute("rowspan") || "", 10);
      if (Number.isInteger(colspan) && colspan > 1 && colspan <= 32) {
        safeEl.setAttribute("colspan", String(colspan));
      }
      if (Number.isInteger(rowspan) && rowspan > 1 && rowspan <= 64) {
        safeEl.setAttribute("rowspan", String(rowspan));
      }
    }

    for (const child of node.childNodes) {
      const cloned = cloneSafeNode(child);
      if (cloned) safeEl.appendChild(cloned);
    }
    return safeEl;
  }

  for (const child of parsed.body.childNodes) {
    const cloned = cloneSafeNode(child);
    if (cloned) fragment.appendChild(cloned);
  }
  return fragment;
}

/**
 * Safely renders plain text with highlighted search matches using pure TextNodes and <mark> elements.
 */
function renderHighlightedTextContent(container, text, query) {
  container.textContent = "";
  const source = String(text || "");
  const needle = String(query || "").trim();

  if (!needle) {
    container.appendChild(document.createTextNode(source));
    return [];
  }

  const lowerSource = source.toLowerCase();
  const lowerNeedle = needle.toLowerCase();
  const needleLen = needle.length;
  const fragment = document.createDocumentFragment();
  const marks = [];
  let cursor = 0;

  while (cursor < source.length) {
    const matchIdx = lowerSource.indexOf(lowerNeedle, cursor);
    if (matchIdx === -1) {
      fragment.appendChild(document.createTextNode(source.slice(cursor)));
      break;
    }
    if (matchIdx > cursor) {
      fragment.appendChild(document.createTextNode(source.slice(cursor, matchIdx)));
    }
    const mark = document.createElement("mark");
    mark.className = "doc-search-hit";
    mark.textContent = source.slice(matchIdx, matchIdx + needleLen);
    fragment.appendChild(mark);
    marks.push(mark);
    cursor = matchIdx + needleLen;
  }

  container.appendChild(fragment);
  return marks;
}

const viewerState = {
  open: false,
  overlayEl: null,
  shellEl: null,
  titleEl: null,
  badgeEl: null,
  metaEl: null,
  stageEl: null,
  zoomGroupEl: null,
  zoomValueEl: null,
  pdfNavGroupEl: null,
  pageInputEl: null,
  pageTotalEl: null,
  prevPageBtn: null,
  nextPageBtn: null,
  fitWidthBtn: null,
  txtSearchBarEl: null,
  txtSearchInputEl: null,
  txtSearchCountEl: null,
  txtSearchPrevBtn: null,
  txtSearchNextBtn: null,
  txtSearchClearBtn: null,
  fullscreenBtn: null,
  downloadBtn: null,
  closeBtn: null,

  // Active document context
  sessionToken: 0,
  renderToken: 0,
  user: null,
  record: null,
  isResume: false,
  previewPayload: null,
  previewType: null,
  onDownload: null,
  onToast: null,
  previousFocusEl: null,
  isFullscreen: false,

  // Zoom & navigation state
  zoom: 1.0,
  pdfDoc: null,
  pdfPageCount: 0,
  pdfCurrentPage: 1,
  pdfFitWidthMode: true,
  pdfObserver: null,
  pdfPageWrappers: [],

  // TXT search state
  txtSource: "",
  txtContentEl: null,
  txtSearchQuery: "",
  txtMarks: [],
  txtActiveMatchIndex: -1,

  // DOCX / Image state
  docxPaperEl: null,
  imageObjectUrl: null,
  imageEl: null
};

function createToolbarSvg(pathD) {
  return `<svg class="doc-viewer-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${pathD}</svg>`;
}

const VIEWER_ICONS = {
  zoomOut: createToolbarSvg('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/>'),
  zoomIn: createToolbarSvg('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/>'),
  prev: createToolbarSvg('<polyline points="15 18 9 12 15 6"/>'),
  next: createToolbarSvg('<polyline points="9 18 15 12 9 6"/>'),
  fitWidth: createToolbarSvg('<path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4"/>'),
  fullscreen: createToolbarSvg('<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>'),
  exitFullscreen: createToolbarSvg('<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7"/>'),
  download: createToolbarSvg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>'),
  close: createToolbarSvg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'),
  search: createToolbarSvg('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>'),
  refresh: createToolbarSvg('<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>')
};

function ensureViewerDom() {
  if (viewerState.overlayEl) return;

  const overlay = document.createElement("div");
  overlay.className = "doc-viewer-overlay";
  overlay.id = "doc-viewer-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "doc-viewer-title");
  overlay.hidden = true;

  overlay.innerHTML = `
    <div class="doc-viewer-shell" id="doc-viewer-shell">
      <header class="doc-viewer-toolbar">
        <div class="doc-viewer-title-group">
          <span class="doc-type-badge doc-type-pdf" id="doc-viewer-badge">PDF</span>
          <div class="doc-viewer-title-copy">
            <h2 id="doc-viewer-title">Document Preview</h2>
            <p id="doc-viewer-meta">Loading document…</p>
          </div>
        </div>

        <div class="doc-viewer-controls" role="toolbar" aria-label="Document viewer controls">
          <div class="doc-viewer-control-group" id="doc-viewer-pdf-nav" hidden>
            <button type="button" class="doc-viewer-btn" id="doc-viewer-prev-page" aria-label="Previous page" title="Previous page">${VIEWER_ICONS.prev}</button>
            <label class="doc-viewer-page-indicator" aria-label="Page number">
              <input type="number" id="doc-viewer-page-input" min="1" value="1" inputmode="numeric" aria-label="Current page">
              <span>/</span>
              <span id="doc-viewer-page-total">1</span>
            </label>
            <button type="button" class="doc-viewer-btn" id="doc-viewer-next-page" aria-label="Next page" title="Next page">${VIEWER_ICONS.next}</button>
          </div>

          <div class="doc-viewer-control-group" id="doc-viewer-zoom-group">
            <button type="button" class="doc-viewer-btn" id="doc-viewer-zoom-out" aria-label="Zoom out" title="Zoom out">${VIEWER_ICONS.zoomOut}</button>
            <button type="button" class="doc-viewer-zoom-readout" id="doc-viewer-zoom-reset" title="Reset zoom to 100%">100%</button>
            <button type="button" class="doc-viewer-btn" id="doc-viewer-zoom-in" aria-label="Zoom in" title="Zoom in">${VIEWER_ICONS.zoomIn}</button>
            <button type="button" class="doc-viewer-btn" id="doc-viewer-fit-width" aria-label="Fit width" title="Fit to width" hidden>${VIEWER_ICONS.fitWidth}</button>
          </div>

          <div class="doc-viewer-control-group doc-viewer-actions-group">
            <button type="button" class="doc-viewer-btn" id="doc-viewer-fullscreen" aria-label="Toggle full screen" title="Full screen">${VIEWER_ICONS.fullscreen}</button>
            <button type="button" class="doc-viewer-btn doc-viewer-btn-primary" id="doc-viewer-download" aria-label="Download document" title="Download document">${VIEWER_ICONS.download}<span class="doc-viewer-btn-label">Download</span></button>
            <button type="button" class="doc-viewer-btn doc-viewer-btn-close" id="doc-viewer-close" aria-label="Close document preview" title="Close (Esc)">${VIEWER_ICONS.close}</button>
          </div>
        </div>
      </header>

      <div class="doc-viewer-search-bar" id="doc-viewer-txt-search" hidden>
        <div class="doc-viewer-search-field">
          ${VIEWER_ICONS.search}
          <input type="search" id="doc-viewer-search-input" placeholder="Search text in this document…" autocomplete="off" spellcheck="false" aria-label="Search text in document">
          <button type="button" class="doc-viewer-search-clear" id="doc-viewer-search-clear" aria-label="Clear search" hidden>${VIEWER_ICONS.close}</button>
        </div>
        <span class="doc-viewer-search-count" id="doc-viewer-search-count" aria-live="polite">0 matches</span>
        <div class="doc-viewer-search-nav">
          <button type="button" class="doc-viewer-btn" id="doc-viewer-search-prev" aria-label="Previous match" title="Previous match (Shift+Enter)" disabled>${VIEWER_ICONS.prev}</button>
          <button type="button" class="doc-viewer-btn" id="doc-viewer-search-next" aria-label="Next match" title="Next match (Enter)" disabled>${VIEWER_ICONS.next}</button>
        </div>
      </div>

      <div class="doc-viewer-stage" id="doc-viewer-stage" tabindex="0" aria-live="polite"></div>
    </div>
  `;

  document.body.appendChild(overlay);

  viewerState.overlayEl = overlay;
  viewerState.shellEl = overlay.querySelector("#doc-viewer-shell");
  viewerState.titleEl = overlay.querySelector("#doc-viewer-title");
  viewerState.badgeEl = overlay.querySelector("#doc-viewer-badge");
  viewerState.metaEl = overlay.querySelector("#doc-viewer-meta");
  viewerState.stageEl = overlay.querySelector("#doc-viewer-stage");
  viewerState.zoomGroupEl = overlay.querySelector("#doc-viewer-zoom-group");
  viewerState.zoomValueEl = overlay.querySelector("#doc-viewer-zoom-reset");
  viewerState.pdfNavGroupEl = overlay.querySelector("#doc-viewer-pdf-nav");
  viewerState.pageInputEl = overlay.querySelector("#doc-viewer-page-input");
  viewerState.pageTotalEl = overlay.querySelector("#doc-viewer-page-total");
  viewerState.prevPageBtn = overlay.querySelector("#doc-viewer-prev-page");
  viewerState.nextPageBtn = overlay.querySelector("#doc-viewer-next-page");
  viewerState.fitWidthBtn = overlay.querySelector("#doc-viewer-fit-width");
  viewerState.txtSearchBarEl = overlay.querySelector("#doc-viewer-txt-search");
  viewerState.txtSearchInputEl = overlay.querySelector("#doc-viewer-search-input");
  viewerState.txtSearchCountEl = overlay.querySelector("#doc-viewer-search-count");
  viewerState.txtSearchPrevBtn = overlay.querySelector("#doc-viewer-search-prev");
  viewerState.txtSearchNextBtn = overlay.querySelector("#doc-viewer-search-next");
  viewerState.txtSearchClearBtn = overlay.querySelector("#doc-viewer-search-clear");
  viewerState.fullscreenBtn = overlay.querySelector("#doc-viewer-fullscreen");
  viewerState.downloadBtn = overlay.querySelector("#doc-viewer-download");
  viewerState.closeBtn = overlay.querySelector("#doc-viewer-close");

  // Backdrop click closes modal
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) {
      closeDocumentViewer();
    }
  });

  viewerState.closeBtn.addEventListener("click", () => closeDocumentViewer());

  viewerState.downloadBtn.addEventListener("click", async () => {
    if (!viewerState.record) return;
    if (typeof viewerState.onDownload === "function") {
      viewerState.downloadBtn.disabled = true;
      try {
        await viewerState.onDownload(viewerState.record);
      } finally {
        viewerState.downloadBtn.disabled = false;
      }
    }
  });

  viewerState.fullscreenBtn.addEventListener("click", () => toggleViewerFullscreen());

  overlay.querySelector("#doc-viewer-zoom-out").addEventListener("click", () => adjustZoom(-0.15));
  overlay.querySelector("#doc-viewer-zoom-in").addEventListener("click", () => adjustZoom(0.15));
  viewerState.zoomValueEl.addEventListener("click", () => setZoom(1.0, false));
  viewerState.fitWidthBtn.addEventListener("click", () => fitPdfToWidth());

  viewerState.prevPageBtn.addEventListener("click", () => jumpToPdfPage(viewerState.pdfCurrentPage - 1));
  viewerState.nextPageBtn.addEventListener("click", () => jumpToPdfPage(viewerState.pdfCurrentPage + 1));
  viewerState.pageInputEl.addEventListener("change", () => {
    const requested = Number.parseInt(viewerState.pageInputEl.value, 10);
    if (Number.isInteger(requested)) {
      jumpToPdfPage(requested);
    } else {
      viewerState.pageInputEl.value = String(viewerState.pdfCurrentPage);
    }
  });
  viewerState.pageInputEl.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      viewerState.pageInputEl.blur();
    }
  });

  // TXT search handlers
  viewerState.txtSearchInputEl.addEventListener("input", () => {
    runTxtSearch(viewerState.txtSearchInputEl.value);
  });
  viewerState.txtSearchInputEl.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      navigateTxtMatch(event.shiftKey ? -1 : 1);
    }
  });
  viewerState.txtSearchPrevBtn.addEventListener("click", () => navigateTxtMatch(-1));
  viewerState.txtSearchNextBtn.addEventListener("click", () => navigateTxtMatch(1));
  viewerState.txtSearchClearBtn.addEventListener("click", () => {
    viewerState.txtSearchInputEl.value = "";
    runTxtSearch("");
    viewerState.txtSearchInputEl.focus();
  });

  document.addEventListener("keydown", handleViewerKeydown);
  document.addEventListener("fullscreenchange", handleNativeFullscreenChange);
}

function handleViewerKeydown(event) {
  if (!viewerState.open) return;

  if (event.key === "Escape") {
    event.preventDefault();
    if (document.fullscreenElement === viewerState.shellEl) {
      document.exitFullscreen().catch(() => {});
    } else if (viewerState.isFullscreen) {
      setFullscreenVisualState(false);
    } else {
      closeDocumentViewer();
    }
    return;
  }

  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f" && viewerState.previewType === "txt") {
    event.preventDefault();
    viewerState.txtSearchInputEl?.focus();
    viewerState.txtSearchInputEl?.select();
    return;
  }

  if ((event.ctrlKey || event.metaKey) && (event.key === "+" || event.key === "=")) {
    event.preventDefault();
    adjustZoom(0.15);
    return;
  }
  if ((event.ctrlKey || event.metaKey) && event.key === "-") {
    event.preventDefault();
    adjustZoom(-0.15);
    return;
  }
  if ((event.ctrlKey || event.metaKey) && event.key === "0") {
    event.preventDefault();
    setZoom(1.0, false);
    return;
  }

  const activeTag = document.activeElement?.tagName?.toUpperCase();
  if (activeTag === "INPUT" || activeTag === "TEXTAREA") return;

  if (viewerState.previewType === "pdf" && viewerState.pdfPageCount > 1) {
    if (event.key === "ArrowRight" || event.key === "PageDown") {
      event.preventDefault();
      jumpToPdfPage(viewerState.pdfCurrentPage + 1);
    } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
      event.preventDefault();
      jumpToPdfPage(viewerState.pdfCurrentPage - 1);
    }
  }
}

function handleNativeFullscreenChange() {
  if (!viewerState.shellEl) return;
  const nativeActive = document.fullscreenElement === viewerState.shellEl;
  if (!nativeActive && viewerState.isFullscreen) {
    setFullscreenVisualState(false);
  }
}

function setFullscreenVisualState(active) {
  viewerState.isFullscreen = Boolean(active);
  viewerState.overlayEl?.classList.toggle("is-fullscreen", viewerState.isFullscreen);
  if (viewerState.fullscreenBtn) {
    viewerState.fullscreenBtn.innerHTML = viewerState.isFullscreen
      ? VIEWER_ICONS.exitFullscreen
      : VIEWER_ICONS.fullscreen;
    viewerState.fullscreenBtn.setAttribute(
      "aria-label",
      viewerState.isFullscreen ? "Exit full screen" : "Enter full screen"
    );
    viewerState.fullscreenBtn.title = viewerState.isFullscreen ? "Exit full screen" : "Full screen";
  }
}

async function toggleViewerFullscreen() {
  const next = !viewerState.isFullscreen;
  setFullscreenVisualState(next);
  try {
    if (next && viewerState.shellEl?.requestFullscreen && !document.fullscreenElement) {
      await viewerState.shellEl.requestFullscreen();
    } else if (!next && document.fullscreenElement) {
      await document.exitFullscreen();
    }
  } catch {
    // CSS full-viewport fallback (.is-fullscreen) already applied for mobile/iOS/Android Chrome
  }
  if (viewerState.previewType === "pdf" && viewerState.pdfFitWidthMode) {
    setTimeout(() => {
      if (viewerState.open && viewerState.previewType === "pdf") {
        void fitPdfToWidth();
      }
    }, 80);
  }
}

function cleanupActiveDocument() {
  viewerState.renderToken += 1;
  if (viewerState.pdfObserver) {
    viewerState.pdfObserver.disconnect();
    viewerState.pdfObserver = null;
  }
  if (viewerState.pdfDoc) {
    try {
      if (typeof viewerState.pdfDoc.loadingTask?.destroy === "function") {
        viewerState.pdfDoc.loadingTask.destroy();
      } else if (typeof viewerState.pdfDoc.destroy === "function") {
        viewerState.pdfDoc.destroy();
      } else if (typeof viewerState.pdfDoc.cleanup === "function") {
        viewerState.pdfDoc.cleanup();
      }
    } catch {
      // Ignore PDF.js cleanup errors
    }
    viewerState.pdfDoc = null;
  }
  viewerState.pdfPageCount = 0;
  viewerState.pdfCurrentPage = 1;
  viewerState.pdfPageWrappers = [];
  if (viewerState.imageObjectUrl) {
    URL.revokeObjectURL(viewerState.imageObjectUrl);
    viewerState.imageObjectUrl = null;
  }
  viewerState.imageEl = null;
  viewerState.docxPaperEl = null;
  viewerState.txtSource = "";
  viewerState.txtContentEl = null;
  viewerState.txtSearchQuery = "";
  viewerState.txtMarks = [];
  viewerState.txtActiveMatchIndex = -1;
}

function updateZoomUi() {
  if (viewerState.zoomValueEl) {
    viewerState.zoomValueEl.textContent = `${Math.round(viewerState.zoom * 100)}%`;
  }
}

function updatePdfNavUi() {
  if (!viewerState.pdfNavGroupEl) return;
  const total = Math.max(1, viewerState.pdfPageCount);
  const current = Math.min(total, Math.max(1, viewerState.pdfCurrentPage));
  viewerState.pdfCurrentPage = current;
  viewerState.pageInputEl.max = String(total);
  viewerState.pageInputEl.value = String(current);
  viewerState.pageTotalEl.textContent = String(total);
  viewerState.prevPageBtn.disabled = current <= 1;
  viewerState.nextPageBtn.disabled = current >= total;
}

function applyNonPdfZoom() {
  updateZoomUi();
  if (viewerState.previewType === "docx" && viewerState.docxPaperEl) {
    viewerState.docxPaperEl.style.fontSize = `${(15 * viewerState.zoom).toFixed(2)}px`;
    const baseWidth = 820;
    viewerState.docxPaperEl.style.maxWidth = `${Math.round(baseWidth * Math.max(0.85, viewerState.zoom))}px`;
  } else if (viewerState.previewType === "txt" && viewerState.txtContentEl) {
    viewerState.txtContentEl.style.fontSize = `${(14 * viewerState.zoom).toFixed(2)}px`;
  } else if (viewerState.previewType === "image" && viewerState.imageEl) {
    viewerState.imageEl.style.width = `${Math.round(viewerState.zoom * 100)}%`;
  }
}

function adjustZoom(delta) {
  const next = Math.min(2.5, Math.max(0.5, Number((viewerState.zoom + delta).toFixed(2))));
  setZoom(next, false);
}

function setZoom(nextZoom, fitWidth = false) {
  viewerState.zoom = Math.min(2.5, Math.max(0.5, Number(nextZoom) || 1.0));
  viewerState.pdfFitWidthMode = Boolean(fitWidth);
  updateZoomUi();

  if (viewerState.previewType === "pdf" && viewerState.pdfDoc) {
    void renderAllPdfPages();
  } else {
    applyNonPdfZoom();
  }
}

async function fitPdfToWidth() {
  if (!viewerState.pdfDoc || !viewerState.stageEl) return;
  try {
    const firstPage = await viewerState.pdfDoc.getPage(1);
    const unscaledViewport = firstPage.getViewport({ scale: 1 });
    const stageStyle = getComputedStyle(viewerState.stageEl);
    const padX = (parseFloat(stageStyle.paddingLeft) || 0) + (parseFloat(stageStyle.paddingRight) || 0);
    const availableWidth = Math.max(260, viewerState.stageEl.clientWidth - padX - 24);
    const targetScale = Math.min(2.0, Math.max(0.5, availableWidth / unscaledViewport.width));
    setZoom(Number(targetScale.toFixed(2)), true);
  } catch {
    setZoom(1.0, false);
  }
}

function jumpToPdfPage(pageNumber) {
  if (!viewerState.pdfPageCount) return;
  const clamped = Math.min(viewerState.pdfPageCount, Math.max(1, pageNumber));
  viewerState.pdfCurrentPage = clamped;
  updatePdfNavUi();
  const wrapper = viewerState.pdfPageWrappers[clamped - 1];
  if (wrapper) {
    wrapper.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

async function renderAllPdfPages() {
  if (!viewerState.pdfDoc || !viewerState.stageEl) return;
  const renderToken = ++viewerState.renderToken;
  const pdfDoc = viewerState.pdfDoc;
  const currentScrollPage = viewerState.pdfCurrentPage;
  const totalPages = pdfDoc.numPages;

  if (viewerState.pdfObserver) {
    viewerState.pdfObserver.disconnect();
    viewerState.pdfObserver = null;
  }

  const pagesContainer = document.createElement("div");
  pagesContainer.className = "doc-viewer-pdf-pages";
  viewerState.stageEl.innerHTML = "";
  viewerState.stageEl.appendChild(pagesContainer);
  viewerState.pdfPageWrappers = [];

  const dpr = Math.min(window.devicePixelRatio || 1, 2.2);

  // Create page placeholders first so scrolling & page jumping feel instant
  for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
    const wrap = document.createElement("div");
    wrap.className = "doc-viewer-page-wrap";
    wrap.dataset.pageNumber = String(pageNum);

    const canvas = document.createElement("canvas");
    canvas.className = "doc-viewer-pdf-canvas";
    canvas.setAttribute("aria-label", `Page ${pageNum} of ${totalPages}`);

    const label = document.createElement("span");
    label.className = "doc-viewer-page-tag";
    label.textContent = `Page ${pageNum} of ${totalPages}`;

    wrap.appendChild(canvas);
    wrap.appendChild(label);
    pagesContainer.appendChild(wrap);
    viewerState.pdfPageWrappers.push(wrap);
  }

  // Track visible page as the user scrolls
  if ("IntersectionObserver" in window) {
    viewerState.pdfObserver = new IntersectionObserver(
      (entries) => {
        if (renderToken !== viewerState.renderToken) return;
        let bestEntry = null;
        for (const entry of entries) {
          if (entry.isIntersecting && (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio)) {
            bestEntry = entry;
          }
        }
        if (bestEntry) {
          const num = Number.parseInt(bestEntry.target.dataset.pageNumber || "", 10);
          if (Number.isInteger(num) && num !== viewerState.pdfCurrentPage) {
            viewerState.pdfCurrentPage = num;
            updatePdfNavUi();
          }
        }
      },
      {
        root: viewerState.stageEl,
        threshold: [0.25, 0.5, 0.75]
      }
    );
    for (const wrap of viewerState.pdfPageWrappers) {
      viewerState.pdfObserver.observe(wrap);
    }
  }

  // Render each page sequentially onto its high-DPI canvas
  for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
    if (renderToken !== viewerState.renderToken) return;
    const page = await pdfDoc.getPage(pageNum);
    if (renderToken !== viewerState.renderToken) return;

    const viewport = page.getViewport({ scale: viewerState.zoom });
    const wrap = viewerState.pdfPageWrappers[pageNum - 1];
    const canvas = wrap?.querySelector("canvas");
    if (!canvas) continue;

    canvas.width = Math.max(1, Math.floor(viewport.width * dpr));
    canvas.height = Math.max(1, Math.floor(viewport.height * dpr));
    canvas.style.width = `${Math.floor(viewport.width)}px`;
    canvas.style.height = `${Math.floor(viewport.height)}px`;

    const context = canvas.getContext("2d", { alpha: false });
    if (!context) continue;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);

    const renderTask = page.render({
      canvasContext: context,
      viewport,
      transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null
    });
    await renderTask.promise;
  }

  if (currentScrollPage > 1 && currentScrollPage <= totalPages && renderToken === viewerState.renderToken) {
    viewerState.pdfPageWrappers[currentScrollPage - 1]?.scrollIntoView({ behavior: "auto", block: "start" });
  }
}

function runTxtSearch(query) {
  viewerState.txtSearchQuery = String(query || "");
  const trimmed = viewerState.txtSearchQuery.trim();
  if (viewerState.txtSearchClearBtn) {
    viewerState.txtSearchClearBtn.hidden = !trimmed;
  }
  if (!viewerState.txtContentEl) return;

  viewerState.txtMarks = renderHighlightedTextContent(
    viewerState.txtContentEl,
    viewerState.txtSource,
    trimmed
  );
  viewerState.txtActiveMatchIndex = viewerState.txtMarks.length > 0 ? 0 : -1;
  updateTxtSearchUi(true);
}

function navigateTxtMatch(step) {
  const count = viewerState.txtMarks.length;
  if (!count) return;
  if (viewerState.txtActiveMatchIndex < 0) {
    viewerState.txtActiveMatchIndex = 0;
  } else {
    viewerState.txtActiveMatchIndex = (viewerState.txtActiveMatchIndex + step + count) % count;
  }
  updateTxtSearchUi(true);
}

function updateTxtSearchUi(scrollIntoView = false) {
  const count = viewerState.txtMarks.length;
  const trimmed = viewerState.txtSearchQuery.trim();

  for (let i = 0; i < count; i += 1) {
    viewerState.txtMarks[i].classList.toggle("is-current", i === viewerState.txtActiveMatchIndex);
  }

  if (viewerState.txtSearchCountEl) {
    if (!trimmed) {
      viewerState.txtSearchCountEl.textContent = "Search text";
    } else if (count === 0) {
      viewerState.txtSearchCountEl.textContent = "No matches";
    } else {
      viewerState.txtSearchCountEl.textContent = `${viewerState.txtActiveMatchIndex + 1} of ${count}`;
    }
  }
  if (viewerState.txtSearchPrevBtn) viewerState.txtSearchPrevBtn.disabled = count === 0;
  if (viewerState.txtSearchNextBtn) viewerState.txtSearchNextBtn.disabled = count === 0;

  if (scrollIntoView && viewerState.txtActiveMatchIndex >= 0) {
    viewerState.txtMarks[viewerState.txtActiveMatchIndex]?.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  }
}

function renderLoadingState(message = "Opening private document…") {
  viewerState.stageEl.innerHTML = "";
  const box = document.createElement("div");
  box.className = "doc-viewer-status-card";
  box.innerHTML = `<span class="loading-spinner" aria-hidden="true"></span>`;
  const text = document.createElement("p");
  text.textContent = message;
  box.appendChild(text);
  viewerState.stageEl.appendChild(box);
}

function renderErrorState(message) {
  viewerState.stageEl.innerHTML = "";
  const box = document.createElement("div");
  box.className = "doc-viewer-status-card is-error";

  const heading = document.createElement("h3");
  heading.textContent = "Could not load document preview";

  const body = document.createElement("p");
  body.textContent = message || "The temporary preview link may have expired. Refresh to generate a new secure link or download the file.";

  const actions = document.createElement("div");
  actions.className = "doc-viewer-status-actions";

  const retryBtn = document.createElement("button");
  retryBtn.type = "button";
  retryBtn.className = "button button-primary button-small";
  retryBtn.innerHTML = `${VIEWER_ICONS.refresh} <span>Refresh preview</span>`;
  retryBtn.addEventListener("click", () => {
    if (viewerState.user && viewerState.record) {
      void loadDocumentIntoViewer(viewerState.sessionToken);
    }
  });

  const downloadBtn = document.createElement("button");
  downloadBtn.type = "button";
  downloadBtn.className = "button button-secondary button-small";
  downloadBtn.textContent = "Download file";
  downloadBtn.addEventListener("click", () => viewerState.downloadBtn?.click());

  actions.appendChild(retryBtn);
  actions.appendChild(downloadBtn);
  box.appendChild(heading);
  box.appendChild(body);
  box.appendChild(actions);
  viewerState.stageEl.appendChild(box);
}

async function loadDocumentIntoViewer(sessionToken) {
  const { user, record, isResume } = viewerState;
  const fileId = record?.file_id || record?.id;
  cleanupActiveDocument();
  viewerState.pdfNavGroupEl.hidden = true;
  viewerState.fitWidthBtn.hidden = true;
  viewerState.txtSearchBarEl.hidden = true;
  viewerState.zoomGroupEl.hidden = false;
  viewerState.zoom = 1.0;
  updateZoomUi();
  renderLoadingState("Generating temporary signed preview link…");

  try {
    const previewPayload = await getDocumentPreview(user, fileId, { isResume });
    if (!viewerState.open || sessionToken !== viewerState.sessionToken) return;

    viewerState.previewPayload = previewPayload;
    const type = String(previewPayload?.preview_type || "other").toLowerCase();
    viewerState.previewType = type;

    const badgeLabel = normalizeFileTypeLabel(previewPayload, type);
    viewerState.badgeEl.textContent = badgeLabel;
    viewerState.badgeEl.className = `doc-type-badge doc-type-${badgeLabel.toLowerCase()}`;
    viewerState.titleEl.textContent = previewPayload.originalName || previewPayload.original_name || record.originalName || "Document";
    viewerState.metaEl.textContent = `${formatBytes(previewPayload.size ?? previewPayload.size_bytes ?? record.size)} · Private signed preview`;

    if (type === "pdf") {
      renderLoadingState("Loading PDF pages…");
      const [pdfjsLib, fetched] = await Promise.all([
        loadPdfJs(),
        fetchDocumentBytesWithRefresh(user, previewPayload, fileId, { isResume })
      ]);
      if (!viewerState.open || sessionToken !== viewerState.sessionToken) return;

      viewerState.previewPayload = fetched.payload;
      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(fetched.arrayBuffer),
        standardFontDataUrl: PDF_STANDARD_FONTS_URL,
        useSystemFonts: true
      });
      const pdfDoc = await loadingTask.promise;
      if (!viewerState.open || sessionToken !== viewerState.sessionToken) {
        try {
          await loadingTask.destroy();
        } catch {}
        return;
      }

      viewerState.pdfDoc = pdfDoc;
      viewerState.pdfPageCount = pdfDoc.numPages;
      viewerState.pdfCurrentPage = 1;
      viewerState.pdfNavGroupEl.hidden = false;
      viewerState.fitWidthBtn.hidden = false;
      viewerState.metaEl.textContent = `${formatBytes(previewPayload.size ?? record.size)} · ${pdfDoc.numPages} ${pdfDoc.numPages === 1 ? "page" : "pages"}`;
      updatePdfNavUi();
      await fitPdfToWidth();
      return;
    }

    if (type === "docx") {
      viewerState.stageEl.innerHTML = "";
      const wrapper = document.createElement("div");
      wrapper.className = "doc-viewer-paper-wrap";

      const paper = document.createElement("article");
      paper.className = "doc-viewer-paper doc-viewer-docx";
      const safeFragment = buildSanitizedDocxFragment(previewPayload.preview_html || "");
      if (safeFragment.childNodes.length === 0) {
        const emptyNote = document.createElement("p");
        emptyNote.className = "doc-viewer-empty-note";
        emptyNote.textContent = "This Word document contains no extractable text preview. Use Download to open the original DOCX file.";
        paper.appendChild(emptyNote);
      } else {
        paper.appendChild(safeFragment);
      }

      wrapper.appendChild(paper);
      viewerState.stageEl.appendChild(wrapper);
      viewerState.docxPaperEl = paper;
      applyNonPdfZoom();
      return;
    }

    if (type === "txt") {
      viewerState.stageEl.innerHTML = "";
      viewerState.txtSearchBarEl.hidden = false;
      viewerState.txtSearchInputEl.value = "";
      viewerState.txtSearchClearBtn.hidden = true;

      const wrapper = document.createElement("div");
      wrapper.className = "doc-viewer-paper-wrap";

      const paper = document.createElement("div");
      paper.className = "doc-viewer-paper doc-viewer-txt";

      if (previewPayload.preview_truncated) {
        const notice = document.createElement("div");
        notice.className = "doc-viewer-notice";
        notice.textContent = "Showing the first 1.5 MB of this text document. Download the file to view the full contents.";
        paper.appendChild(notice);
      }

      const pre = document.createElement("pre");
      pre.className = "doc-viewer-txt-body";
      paper.appendChild(pre);
      wrapper.appendChild(paper);
      viewerState.stageEl.appendChild(wrapper);

      viewerState.txtSource = String(previewPayload.preview_text || "");
      viewerState.txtContentEl = pre;
      const lineCount = Number(previewPayload.preview_line_count) || 0;
      viewerState.metaEl.textContent = `${formatBytes(previewPayload.size ?? record.size)}${lineCount ? ` · ${lineCount.toLocaleString()} lines` : ""}`;
      runTxtSearch("");
      applyNonPdfZoom();
      return;
    }

    if (type === "image") {
      renderLoadingState("Loading private image…");
      const fetched = await fetchDocumentBytesWithRefresh(user, previewPayload, fileId, { isResume });
      if (!viewerState.open || sessionToken !== viewerState.sessionToken) return;

      const mime = previewPayload.contentType || previewPayload.content_type || "image/png";
      const blobUrl = URL.createObjectURL(new Blob([fetched.arrayBuffer], { type: mime }));
      viewerState.imageObjectUrl = blobUrl;

      viewerState.stageEl.innerHTML = "";
      const wrap = document.createElement("div");
      wrap.className = "doc-viewer-image-wrap";
      const img = document.createElement("img");
      img.className = "doc-viewer-image";
      img.src = blobUrl;
      img.alt = previewPayload.originalName || "Uploaded image";
      wrap.appendChild(img);
      viewerState.stageEl.appendChild(wrap);
      viewerState.imageEl = img;
      applyNonPdfZoom();
      return;
    }

    viewerState.zoomGroupEl.hidden = true;
    renderErrorState("Inline preview is available for PDF, DOCX, TXT, and image files. Use Download to open this file on your device.");
  } catch (error) {
    if (!viewerState.open || sessionToken !== viewerState.sessionToken) return;
    renderErrorState(error?.message || "Could not load this document right now.");
  }
}

export function openDocumentViewer(user, record, { isResume = false, onDownload = null, onToast = null } = {}) {
  if (!user || !record) return;
  ensureViewerDom();

  viewerState.sessionToken += 1;
  viewerState.open = true;
  viewerState.user = user;
  viewerState.record = record;
  viewerState.isResume = Boolean(isResume);
  viewerState.onDownload = onDownload;
  viewerState.onToast = onToast;
  viewerState.previousFocusEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;

  const badgeLabel = normalizeFileTypeLabel(record);
  viewerState.badgeEl.textContent = badgeLabel;
  viewerState.badgeEl.className = `doc-type-badge doc-type-${badgeLabel.toLowerCase()}`;
  viewerState.titleEl.textContent = record.originalName || record.original_name || record.title || "Document";
  viewerState.metaEl.textContent = `${formatBytes(record.size ?? record.size_bytes)} · Opening preview…`;

  setFullscreenVisualState(false);
  viewerState.overlayEl.hidden = false;
  document.body.classList.add("doc-viewer-open");

  requestAnimationFrame(() => {
    viewerState.closeBtn?.focus();
  });

  void loadDocumentIntoViewer(viewerState.sessionToken);
}

export function closeDocumentViewer() {
  if (!viewerState.open) return;
  viewerState.open = false;
  viewerState.sessionToken += 1;
  cleanupActiveDocument();

  if (document.fullscreenElement === viewerState.shellEl) {
    document.exitFullscreen().catch(() => {});
  }
  setFullscreenVisualState(false);

  if (viewerState.overlayEl) {
    viewerState.overlayEl.hidden = true;
  }
  document.body.classList.remove("doc-viewer-open");

  const returnFocus = viewerState.previousFocusEl;
  viewerState.previousFocusEl = null;
  if (returnFocus && document.contains(returnFocus)) {
    returnFocus.focus();
  }
}

export function isDocumentViewerOpen() {
  return viewerState.open;
}
