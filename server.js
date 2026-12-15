const express = require("express");
const compression = require("compression");
const fs = require("fs");
const path = require("path");

for (const envName of [".env.local", ".env"]) {
  const envPath = path.join(__dirname, envName);
  if (fs.existsSync(envPath)) {
    try {
      const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) continue;
        const eq = line.indexOf("=");
        if (eq <= 0) continue;
        const key = line.slice(0, eq).trim();
        let val = line.slice(eq + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        if (key && !(key in process.env)) {
          process.env[key] = val;
        }
      }
    } catch {
      // Ignore unreadable local env files
    }
  }
}

const apiRouter = require("./server/api-router");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const APP_NAME = process.env.APP_NAME || "CareerGo";
const frontendDir = path.join(__dirname, "frontend");
const publicDir = path.join(__dirname, "public");
const supabaseUmdPath = path.join(__dirname, "node_modules", "@supabase", "supabase-js", "dist", "umd", "supabase.js");
const pdfJsModulePath = path.join(__dirname, "node_modules", "pdfjs-dist", "build", "pdf.min.mjs");
const pdfJsWorkerPath = path.join(__dirname, "node_modules", "pdfjs-dist", "build", "pdf.worker.min.mjs");
const pdfJsStandardFontsDir = path.join(__dirname, "node_modules", "pdfjs-dist", "standard_fonts");

app.disable("x-powered-by");

// Gzip/deflate compression for HTML, JS, CSS, JSON, and SVG payloads (> 1 KB)
app.use(compression({ threshold: 1024 }));

app.use(express.json({ limit: "2mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: APP_NAME });
});

app.get("/api/v1/health", (_req, res) => {
  res.json({ status: "ok", service: APP_NAME });
});

app.get("/vendor/supabase.js", (_req, res) => {
  if (!fs.existsSync(supabaseUmdPath)) {
    return res.status(404).type("text/plain").send("Supabase client bundle not found.");
  }
  res.setHeader("Cache-Control", "public, max-age=86400, immutable");
  return res.type("application/javascript").sendFile(supabaseUmdPath);
});

app.get("/vendor/pdf.min.mjs", (_req, res) => {
  if (!fs.existsSync(pdfJsModulePath)) {
    return res.status(404).type("text/plain").send("PDF viewer library not found.");
  }
  res.setHeader("Cache-Control", "public, max-age=86400, immutable");
  return res.type("application/javascript; charset=utf-8").sendFile(pdfJsModulePath);
});

app.get("/vendor/pdf.worker.min.mjs", (_req, res) => {
  if (!fs.existsSync(pdfJsWorkerPath)) {
    return res.status(404).type("text/plain").send("PDF viewer worker not found.");
  }
  res.setHeader("Cache-Control", "public, max-age=86400, immutable");
  return res.type("application/javascript; charset=utf-8").sendFile(pdfJsWorkerPath);
});

if (fs.existsSync(pdfJsStandardFontsDir)) {
  app.use("/vendor/pdf-standard-fonts", express.static(pdfJsStandardFontsDir, {
    etag: true,
    maxAge: "1d",
    immutable: true
  }));
}

app.use("/api/v1", apiRouter);

app.use("/api", (_req, res) => {
  res.status(404).json({
    detail: "API endpoint not found."
  });
});

function escapeHtmlValue(value) {
  return String(value || "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[ch]);
}

function getSupportEmail() {
  const raw = String(
    process.env.SUPPORT_EMAIL ||
    process.env.BOOTSTRAP_SUPER_ADMIN_EMAIL ||
    "support@careergo.app"
  ).trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw) ? raw : "support@careergo.app";
}

function sendLegalPage(res, filename) {
  const filePath = path.join(frontendDir, filename);
  const rawHtml = fs.readFileSync(filePath, "utf8");
  const supportEmail = escapeHtmlValue(getSupportEmail());
  const rendered = rawHtml.replace(/\{\{SUPPORT_EMAIL\}\}/g, supportEmail);
  res.status(200);
  res.setHeader("Cache-Control", "public, max-age=300");
  return res.type("text/html; charset=utf-8").send(rendered);
}

app.get(["/privacy", "/privacy/", "/privacy.html"], (_req, res) => {
  return sendLegalPage(res, "privacy.html");
});

app.get(["/terms", "/terms/", "/terms.html"], (_req, res) => {
  return sendLegalPage(res, "terms.html");
});

app.get("/favicon.ico", (_req, res) => {
  const logoPath = path.join(publicDir, "assets", "careergo-logo.png");
  if (!fs.existsSync(logoPath)) {
    return res.status(404).end();
  }
  res.setHeader("Cache-Control", "public, max-age=86400");
  return res.type("image/png").sendFile(logoPath);
});

const staticOptions = {
  etag: true,
  lastModified: true,
  setHeaders(res, filePath) {
    if (/\.(png|jpe?g|webp|svg|ico|woff2?)$/i.test(filePath)) {
      res.setHeader("Cache-Control", "public, max-age=86400");
    } else if (/\.(js|css)$/i.test(filePath)) {
      // Revalidate via ETag/304 so updated ES modules never collide with stale cached sub-modules
      res.setHeader("Cache-Control", "public, no-cache");
    } else if (/\.html$/i.test(filePath)) {
      res.setHeader("Cache-Control", "no-cache");
    }
  }
};

app.use(express.static(publicDir, staticOptions));
app.use(express.static(frontendDir, staticOptions));

app.use((req, res, next) => {
  if (req.method !== "GET" || path.extname(req.path)) {
    return next();
  }
  res.status(200);
  res.setHeader("Cache-Control", "no-cache");
  return res.sendFile(path.join(frontendDir, "index.html"));
});

const { getSupabaseConfigDiagnostics } = require("./server/supabase-client");

app.listen(PORT, HOST, () => {
  const diag = getSupabaseConfigDiagnostics();
  console.log(`${APP_NAME} server running at http://${HOST}:${PORT}`);
  console.log(
    `Supabase config check: url=${diag.env.supabaseUrlPresent && diag.env.supabaseUrlValid}, anonKey=${diag.env.supabaseAnonKeyPresent}, serviceRoleKey=${diag.env.supabaseServiceRoleKeyPresent}`
  );
  if (diag.diagnostics.length) {
    console.warn("Supabase configuration notices:", diag.diagnostics.join(" | "));
  }
});
