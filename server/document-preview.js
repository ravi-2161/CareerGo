const mammoth = require("mammoth");
const { extractDocxText } = require("./resume-parser");

const MAX_TXT_PREVIEW_BYTES = 1500 * 1024; // 1.5 MB text preview cap

const ALLOWED_DOCX_TAGS = new Set([
  "h1", "h2", "h3", "h4", "h5", "h6",
  "p", "br", "hr",
  "ul", "ol", "li",
  "table", "thead", "tbody", "tfoot", "tr", "th", "td",
  "strong", "b", "em", "i", "u", "s", "sub", "sup",
  "blockquote", "pre", "code", "span", "div", "a"
]);

const VOID_TAGS = new Set(["br", "hr"]);

function escapeHtml(text) {
  return String(text || "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[ch]);
}

function sanitizeSafeUrl(rawUrl) {
  const value = String(rawUrl || "").trim();
  if (!value) return null;
  // Block protocol-relative or unsafe schemes (javascript:, data:, vbscript:, file:)
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "mailto:") {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Strictly allowlist-sanitizes HTML generated from user-uploaded DOCX documents.
 * Strips all active content (scripts, styles, iframes, svgs, event handlers, unsafe URLs)
 * while preserving headings, paragraphs, lists, tables, and safe external links.
 */
function sanitizeDocxHtml(rawHtml) {
  let html = String(rawHtml || "");
  // Remove dangerous elements along with their inner contents
  html = html.replace(/<(script|style|iframe|object|embed|svg|math|form|input|button|textarea|select|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  html = html.replace(/<(script|style|iframe|object|embed|svg|math|form|input|button|textarea|select|img|link|meta|base)\b[^>]*\/?>/gi, "");
  html = html.replace(/<!--[\s\S]*?-->/g, "");

  return html.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (match, rawTag, rawAttrs) => {
    const tag = String(rawTag || "").toLowerCase();
    if (!ALLOWED_DOCX_TAGS.has(tag)) {
      return "";
    }
    const isClosing = match.startsWith("</");
    if (isClosing) {
      return VOID_TAGS.has(tag) ? "" : `</${tag}>`;
    }
    if (VOID_TAGS.has(tag)) {
      return `<${tag}>`;
    }

    const attrs = [];
    if (tag === "a") {
      const hrefMatch = String(rawAttrs || "").match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i);
      const rawHref = hrefMatch ? (hrefMatch[1] || hrefMatch[2] || hrefMatch[3] || "") : "";
      const decodedHref = rawHref.replace(/&amp;/g, "&");
      const safeHref = sanitizeSafeUrl(decodedHref);
      if (safeHref) {
        attrs.push(`href="${escapeHtml(safeHref)}"`);
        attrs.push('target="_blank"');
        attrs.push('rel="noopener noreferrer"');
      }
    } else if (tag === "td" || tag === "th") {
      const colspanMatch = String(rawAttrs || "").match(/\bcolspan\s*=\s*["']?(\d{1,2})["']?/i);
      const rowspanMatch = String(rawAttrs || "").match(/\browspan\s*=\s*["']?(\d{1,2})["']?/i);
      if (colspanMatch && Number(colspanMatch[1]) > 1) {
        attrs.push(`colspan="${Math.min(20, Number(colspanMatch[1]))}"`);
      }
      if (rowspanMatch && Number(rowspanMatch[1]) > 1) {
        attrs.push(`rowspan="${Math.min(50, Number(rowspanMatch[1]))}"`);
      }
    }
    return attrs.length ? `<${tag} ${attrs.join(" ")}>` : `<${tag}>`;
  });
}

function detectDocumentType(record) {
  const mime = String(record?.contentType || record?.content_type || "").toLowerCase().split(";")[0].trim();
  const name = String(record?.originalName || record?.original_name || "").toLowerCase();
  if (mime === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    || name.endsWith(".docx")
  ) {
    return "docx";
  }
  if (mime === "text/plain" || name.endsWith(".txt")) return "txt";
  if (mime.startsWith("image/") || /\.(png|jpe?g|webp)$/i.test(name)) return "image";
  return "other";
}

async function renderDocxPreviewHtml(buffer) {
  if (!Buffer.isBuffer(buffer) || !buffer.length) {
    return { html: "<p>This document appears to be empty.</p>", warningsCount: 0, fallbackUsed: false };
  }
  try {
    const result = await mammoth.convertToHtml(
      { buffer },
      {
        // Strip embedded binary images in preview to keep payloads fast & strictly sanitized
        convertImage: mammoth.images.imgElement(() => Promise.resolve({ src: "" }))
      }
    );
    const sanitized = sanitizeDocxHtml(result.value || "").trim();
    if (sanitized) {
      return {
        html: sanitized,
        warningsCount: Array.isArray(result.messages) ? result.messages.length : 0,
        fallbackUsed: false
      };
    }
  } catch {
    // Fall through to plain-text DOCX extraction fallback
  }

  const plain = extractDocxText(buffer);
  if (!plain) {
    return {
      html: "<p>Could not extract formatted content from this Word document. Use Download to open the original file.</p>",
      warningsCount: 1,
      fallbackUsed: true
    };
  }
  const paragraphs = plain
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, "<br>")}</p>`)
    .join("");
  return {
    html: paragraphs,
    warningsCount: 1,
    fallbackUsed: true
  };
}

function renderTxtPreviewText(buffer) {
  if (!Buffer.isBuffer(buffer) || !buffer.length) {
    return { text: "", truncated: false, lineCount: 0 };
  }
  const truncated = buffer.length > MAX_TXT_PREVIEW_BYTES;
  const slice = truncated ? buffer.subarray(0, MAX_TXT_PREVIEW_BYTES) : buffer;

  let decoded = "";
  if (slice.length >= 2 && slice[0] === 0xff && slice[1] === 0xfe) {
    decoded = slice.subarray(2).toString("utf16le");
  } else if (slice.length >= 3 && slice[0] === 0xef && slice[1] === 0xbb && slice[2] === 0xbf) {
    decoded = slice.subarray(3).toString("utf8");
  } else {
    decoded = slice.toString("utf8");
  }

  const normalized = decoded.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lineCount = normalized ? normalized.split("\n").length : 0;
  return { text: normalized, truncated, lineCount };
}

module.exports = {
  detectDocumentType,
  sanitizeDocxHtml,
  renderDocxPreviewHtml,
  renderTxtPreviewText
};
