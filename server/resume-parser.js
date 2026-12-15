const zlib = require("zlib");

function decodeXmlEntities(text) {
  return String(text || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
}

/**
 * Extracts plain text from a DOCX (OOXML ZIP) buffer without external native dependencies.
 * Reads ZIP entries for word/document.xml, headers, and footers, inflates them, and preserves line breaks.
 */
function extractDocxText(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 30) return "";
  // Locate End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1;
  const minOffset = Math.max(0, buffer.length - 65557);
  for (let i = buffer.length - 22; i >= minOffset; i -= 1) {
    if (
      buffer[i] === 0x50 &&
      buffer[i + 1] === 0x4b &&
      buffer[i + 2] === 0x05 &&
      buffer[i + 3] === 0x06
    ) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return "";

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const centralDirOffset = buffer.readUInt32LE(eocdOffset + 16);
  if (centralDirOffset >= buffer.length) return "";

  const xmlParts = [];
  let cursor = centralDirOffset;

  for (let idx = 0; idx < totalEntries && cursor + 46 <= buffer.length; idx += 1) {
    if (
      buffer[cursor] !== 0x50 ||
      buffer[cursor + 1] !== 0x4b ||
      buffer[cursor + 2] !== 0x01 ||
      buffer[cursor + 3] !== 0x02
    ) {
      break;
    }
    const compressionMethod = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const fileNameLen = buffer.readUInt16LE(cursor + 28);
    const extraLen = buffer.readUInt16LE(cursor + 30);
    const commentLen = buffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = buffer.readUInt32LE(cursor + 42);
    const fileName = buffer.toString("utf8", cursor + 46, cursor + 46 + fileNameLen);

    cursor += 46 + fileNameLen + extraLen + commentLen;

    if (!/^word\/(document|header\d*|footer\d*)\.xml$/i.test(fileName)) {
      continue;
    }
    if (localHeaderOffset + 30 > buffer.length) continue;
    const localNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > buffer.length) continue;

    const compressedSlice = buffer.subarray(dataStart, dataEnd);
    let xmlBuffer = null;
    try {
      if (compressionMethod === 0) {
        xmlBuffer = compressedSlice;
      } else if (compressionMethod === 8) {
        xmlBuffer = zlib.inflateRawSync(compressedSlice);
      }
    } catch {
      continue;
    }
    if (!xmlBuffer) continue;
    const xml = xmlBuffer.toString("utf8");
    const text = decodeXmlEntities(
      xml
        .replace(/<w:tab\b[^>]*\/>/g, "\t")
        .replace(/<w:br\b[^>]*\/>/g, "\n")
        .replace(/<\/w:p>/g, "\n")
        .replace(/<\/w:tr>/g, "\n")
        .replace(/<\/w:tc>/g, " | ")
        .replace(/<[^>]+>/g, "")
    );
    if (text.trim()) {
      xmlParts.push(text.trim());
    }
  }

  return xmlParts
    .join("\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function decodePdfLiteralString(raw) {
  let out = "";
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch !== "\\") {
      out += ch;
      continue;
    }
    const next = raw[i + 1];
    if (next === undefined) break;
    if (next === "n") { out += "\n"; i += 1; }
    else if (next === "r") { out += " "; i += 1; }
    else if (next === "t") { out += " "; i += 1; }
    else if (next === "(" || next === ")" || next === "\\") { out += next; i += 1; }
    else if (/[0-7]/.test(next)) {
      const oct = raw.slice(i + 1, i + 4).match(/^[0-7]{1,3}/)[0];
      out += String.fromCharCode(parseInt(oct, 8));
      i += oct.length;
    } else {
      i += 1;
    }
  }
  return out;
}

function extractTextFromPdfContentStream(streamText) {
  const lines = [];
  // Match Tj strings: (text) Tj
  const tjRegex = /\(((?:\\.|[^\\)])*)\)\s*Tj/g;
  let m;
  while ((m = tjRegex.exec(streamText)) !== null) {
    const decoded = decodePdfLiteralString(m[1]).trim();
    if (decoded) lines.push(decoded);
  }
  // Match TJ arrays: [(text) -20 (more)] TJ
  const tjArrayRegex = /\[((?:[^\]])*?)\]\s*TJ/g;
  while ((m = tjArrayRegex.exec(streamText)) !== null) {
    const inner = m[1];
    const parts = [];
    const strRegex = /\(((?:\\.|[^\\)])*)\)/g;
    let sm;
    while ((sm = strRegex.exec(inner)) !== null) {
      parts.push(decodePdfLiteralString(sm[1]));
    }
    const joined = parts.join("").trim();
    if (joined) lines.push(joined);
  }
  return lines.join(" ");
}

/**
 * Extracts readable text from text-based PDFs (including FlateDecode compressed content streams).
 */
function extractPdfText(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 16) return "";
  const latin = buffer.toString("latin1");
  const collected = [];

  // 1. Decompress FlateDecode streams and parse PDF text operators
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match;
  let streamCount = 0;
  while ((match = streamRegex.exec(latin)) !== null && streamCount < 80) {
    streamCount += 1;
    const rawStream = Buffer.from(match[1], "latin1");
    let contentText = "";
    try {
      contentText = zlib.inflateSync(rawStream).toString("latin1");
    } catch {
      try {
        contentText = zlib.inflateRawSync(rawStream).toString("latin1");
      } catch {
        contentText = match[1];
      }
    }
    if (contentText && (contentText.includes("Tj") || contentText.includes("TJ"))) {
      const extracted = extractTextFromPdfContentStream(contentText);
      if (extracted) collected.push(extracted);
    }
  }

  // 2. Fallback: uncompressed Tj/TJ directly in PDF
  if (collected.join(" ").trim().length < 40) {
    const direct = extractTextFromPdfContentStream(latin);
    if (direct) collected.push(direct);
  }

  const combined = collected
    .join("\n")
    .replace(/[^\x20-\x7E\n\t]/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (combined.length >= 40) {
    return combined;
  }

  // 3. Final printable-chunk fallback
  const chunks = latin.match(/[A-Za-z0-9@.+/#:,()_\- ]{5,}/g) || [];
  return chunks
    .filter((chunk) => !/^(obj|endobj|stream|endstream|xref|trailer|FlateDecode|Type|Font|Page|Pages|Catalog|MediaBox|Filter|Length)$/i.test(chunk.trim()))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractReadableText(buffer, contentType = "", originalName = "") {
  if (!Buffer.isBuffer(buffer) || !buffer.length) return "";
  const lowerType = String(contentType || "").toLowerCase();
  const lowerName = String(originalName || "").toLowerCase();

  if (lowerType === "text/plain" || lowerName.endsWith(".txt")) {
    return buffer.toString("utf8").replace(/\r\n/g, "\n").trim();
  }
  if (
    lowerType.includes("wordprocessingml") ||
    lowerName.endsWith(".docx") ||
    (buffer[0] === 0x50 && buffer[1] === 0x4b)
  ) {
    const docxText = extractDocxText(buffer);
    if (docxText) return docxText;
  }
  if (
    lowerType === "application/pdf" ||
    lowerName.endsWith(".pdf") ||
    buffer.subarray(0, 5).toString("latin1") === "%PDF-"
  ) {
    return extractPdfText(buffer);
  }
  return buffer.toString("utf8").replace(/[^\x20-\x7E\n\t]/g, " ").replace(/\s+/g, " ").trim();
}

function redactContactPiiForAi(text) {
  return String(text || "")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted-email]")
    .replace(/(?:\+?\d[\d\s\-()]{8,16}\d)/g, "[redacted-phone]")
    .trim();
}

module.exports = {
  extractReadableText,
  extractDocxText,
  extractPdfText,
  redactContactPiiForAi
};
