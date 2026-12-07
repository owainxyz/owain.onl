// files come from build.mjs
const headers = {
  "Content-Security-Policy":
    "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Strict-Transport-Security": "max-age=31536000",
};
const errorHeaders = {
  ...headers,
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "Content-Security-Policy":
    "default-src 'none'; style-src 'unsafe-inline'; font-src https://owain.onl; img-src https://owain.onl; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};
const pages = {
  "/": [files.index, "text/html; charset=utf-8"],
  "/site.css": [files.css, "text/css"],
  "/app.js": [files.app, "text/javascript"],
  "/favicon.svg": [files.icon, "image/svg+xml"],
  "/favicon.ico": [files.icon, "image/svg+xml"],
};
const fonts = { "/fonts/scp.woff2": "latin-400-normal", "/fonts/scp-700.woff2": "latin-700-normal" };
const statCards = ["overview", "languages", "contributed"];
const gatewayErrors = [502, 503, 504, 520, 521, 522, 523, 524, 530];
const errorText = {
  404: ["Not Found", "No such file or directory"],
  502: ["Bad Gateway", "Input/output error"],
};

const escapeHtml = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const pad = n => String(n).padStart(2, "0");

function londonTime(date) {
  const t = new Date(date.toLocaleString("en-US", { timeZone: "Europe/London" }));
  const day = pad(t.getMonth() + 1) + "/" + pad(t.getDate()) + "/" + t.getFullYear();
  return day + " | " + pad(t.getHours()) + ":" + pad(t.getMinutes()) + ":" + pad(t.getSeconds());
}

function errorPage(code, url) {
  let path;
  try {
    path = decodeURIComponent(url.pathname);
  } catch {
    path = url.pathname;
  }
  path = path.slice(0, 48) || "/";
  const now = new Date();
  const uptime = Math.floor(now.getTime() / 60000) % 1440;
  const values = {
    CODE: code,
    MSG: errorText[code][0],
    ERR: errorText[code][1],
    PATH: escapeHtml(path),
    URL: escapeHtml(url.host + path),
    HOST: escapeHtml(url.host),
    TIME: londonTime(now),
    UPTIME: Math.floor(uptime / 60) + " hours, " + (uptime % 60) + " mins",
  };
  const body = files.error.replace(/{{([A-Z]+)}}/g, (m, key) => values[key] ?? m);
  return new Response(body, { status: code, headers: errorHeaders });
}

async function proxy(req, url) {
  let res;
  try {
    res = await fetch(req);
  } catch {
    return errorPage(502, url);
  }
  const isHtml = (res.headers.get("content-type") || "").includes("text/html");
  if (gatewayErrors.includes(res.status) && isHtml) return errorPage(502, url);
  return res;
}

async function cached(src, type, ttl, extra = {}) {
  const res = await fetch(src, { cf: { cacheTtl: ttl, cacheEverything: true } });
  return new Response(res.body, {
    status: res.status,
    headers: { "Content-Type": type, "Cache-Control": "public, max-age=" + ttl, ...extra },
  });
}

export default {
  async fetch(req, env = {}) {
    const url = new URL(req.url);
    const proxied = (env.PROXIED || "").split(",");
    const host = url.hostname;
    const path = url.pathname;

    if (proxied.includes(host)) return proxy(req, url);
    if (host === "www.owain.onl") return Response.redirect("https://owain.onl" + path, 301);
    if (host === "git.owain.onl") {
      return Response.redirect("https://git.gentoo.lol" + (path === "/" ? "/owainxyz" : path) + url.search, 302);
    }
    if (host === "cv.owain.onl" && path === "/" && files.cv) {
      return new Response(files.cv, {
        headers: { ...headers, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" },
      });
    }
    if (path === "/502") return errorPage(502, url);

    const page = pages[path];
    if (page) {
      return new Response(page[0], { headers: { ...headers, "Content-Type": page[1], "Cache-Control": "no-cache" } });
    }

    const card = statCards.find(name => path === "/stats/" + name + ".svg");
    if (card) {
      return cached("https://stats.gentoo.lol/light/" + card + ".svg", "image/svg+xml", 3600, {
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
      });
    }

    if (fonts[path]) {
      const src = "https://cdn.jsdelivr.net/fontsource/fonts/source-code-pro@latest/" + fonts[path] + ".woff2";
      return cached(src, "font/woff2", 604800, { "Access-Control-Allow-Origin": "*" });
    }

    return errorPage(404, url);
  },
};
