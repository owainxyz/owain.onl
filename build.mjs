// bundle src into worker.js
import fs from "node:fs";

const read = name => fs.readFileSync(new URL("src/" + name, import.meta.url), "utf8");
const maybe = name => (fs.existsSync(new URL("src/" + name, import.meta.url)) ? read(name) : "");
const files = {
  index: read("index.html"),
  css: read("site.css"),
  app: read("app.js"),
  icon: read("favicon.svg"),
  cv: maybe("cv.html"),
  error: read("error.html"),
};

const out = "// built from src, do not edit\nconst files = " + JSON.stringify(files) + ";\n" + read("server.js");
fs.writeFileSync(new URL("worker.js", import.meta.url), out);
console.log("built worker.js");
