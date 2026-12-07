(() => {
  const $ = s => document.querySelector(s),
    stage = $("#stage"),
    kbd = $("#kbd");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const plain = h => {
    const d = document.createElement("div");
    d.innerHTML = h;
    return d.textContent;
  };
  const pad = (s, n) => String(s).padStart(n),
    rpad = (s, n) => String(s).padEnd(n);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const go = u => window.open(u, "_blank", "noopener");
  const t0 = Date.now();
  const shellPath = "/home/owain/.local/bin/oksh";

  // scale the screen to fit
  let scale = 1;
  const fit = () => {
    scale = Math.min(innerWidth / 1366, innerHeight / 768);
    stage.style.transform =
      "translate(" +
      Math.round((innerWidth - 1366 * scale) / 2) +
      "px," +
      Math.round((innerHeight - 768 * scale) / 2) +
      "px) scale(" +
      scale +
      ")";
  };
  addEventListener("resize", fit);
  fit();

  // links
  const links = {
    "gentoo.lol": "https://gentoo.lol",
    "git.gentoo.lol": "https://git.gentoo.lol/owainxyz",
    "search.owain.onl": "https://search.owain.onl",
    github: "https://github.com/owainxyz",
  };
  const link = (u, t) => '<a data-u="' + esc(u) + '">' + esc(t) + "</a>";
  const linkPattern = /https?:\/\/[^\s<>"')]+|\b(?:[a-z0-9-]+\.)+(?:lol|onl|com|org|net|io)\b(?:\/[^\s<>"')]*)?/gi;
  // escape text and link urls
  const linkify = (s, cur = -1) => {
    const marks = [];
    s.replace(linkPattern, (m, i) => {
      marks.push([i, i + m.length, /^https?:/.test(m) ? m : "https://" + m]);
      return m;
    });
    const seg = (a, b) =>
      cur >= a && cur < b
        ? esc(s.slice(a, cur)) + '<span class="cur">' + esc(s[cur]) + "</span>" + esc(s.slice(cur + 1, b))
        : esc(s.slice(a, b));
    let h = "",
      i = 0;
    for (const [a, b, u] of marks) {
      h += seg(i, a) + '<a data-u="' + esc(u) + '">' + seg(a, b) + "</a>";
      i = b;
    }
    h += seg(i, s.length);
    if (cur >= s.length) h += '<span class="cur"> </span>';
    return h;
  };

  // text files
  const aboutText = `# owain

i contribute to open source linux projects
and host everything i run myself.

## contributing
lian-li-linux         7 merged prs, nix and rgb
                      github.com/sgtaziz/lian-li-linux

## repos
DuckDuckXNG           searxng, duckduckgo style
nollie-rgb-linux      nollie16 rgb control
+ more                github.com/owainxyz

## elsewhere
gentoo.lol            my main site
git.owain.onl         my code
search.owain.onl      search, no tracking
cv.owain.onl          cv`;
  const readmeText = `owain.onl

cat about.md to start, help for the commands`;
  const helpText = `*help.txt*     owain.onl: keys and commands

desktop
  hover          focus a window
  drag           move a window
  rmb drag       resize a window
  alt+p          launcher, or double-click the desktop
  alt+enter      new terminal
  alt+shift+c    close the focused window
  alt+j / alt+k  focus next / previous window
  alt+1..9       switch workspace
  alt+shift+1..9 send the window to a workspace

my commands
  about          open about.md
  open SITE      open a site, see ls ~/sites
  search TEXT    search the web with search.owain.onl
  foot           new terminal
  rofi           launcher
  yazi [DIR]     file manager
  top            process monitor, q to quit
  fastfetch      system info

yazi
  j k            move down / up
  h l            parent / open
  enter          open in vim, or a link in the browser
  .              show hidden files
  q              quit

vim
  i a o          insert, esc to stop
  :w :q :wq      save, quit, both
  :e FILE        open a file
  dd yy p x u    delete, copy, paste, cut, undo
  gg G w b       top, bottom, next word, back a word
  :set nu        line numbers
  :q             close this help

shell
  pipes, > >>, && || ;, $VAR, $((1+2)), $(cmd)
  tab completes, up/down for history
  ctrl+c ctrl+l ctrl+u ctrl+w`;

  // in memory filesystem
  const now = Date.now();
  const mkFile = f => ({ f, t: now }),
    mkDir = d => ({ d, t: now });
  const sites = {};
  for (const k in links) sites[k] = { l: links[k], t: now };
  const bins = {};
  "ash busybox cat cp date echo grep ls mkdir mv pwd rm sh sleep touch uname vi"
    .split(" ")
    .forEach(b => (bins[b] = mkFile("\x7fELF")));
  const ubins = {};
  "clear env fastfetch find foot free head id less man rofi sort tail top tree uniq uptime vim wc which whoami yazi"
    .split(" ")
    .forEach(b => (ubins[b] = mkFile("\x7fELF")));
  const rootDir = mkDir({
    bin: mkDir(bins),
    dev: mkDir({ null: mkFile("") }),
    etc: mkDir({
      motd: mkFile("Welcome to Alpine Linux"),
      hostname: mkFile("onl"),
      shells: mkFile("/bin/ash\n/bin/sh\n" + shellPath),
      "os-release": mkFile(
        'NAME="Alpine Linux"\nID=alpine\nVERSION_ID=3.24.0\nPRETTY_NAME="Alpine Linux v3.24"\nHOME_URL="https://alpinelinux.org/"',
      ),
      passwd: mkFile("root:x:0:0:root:/root:/bin/ash\nowain:x:1000:1000:owain:/home/owain:" + shellPath),
    }),
    home: mkDir({
      owain: mkDir({
        "about.md": mkFile(aboutText),
        "readme.txt": mkFile(readmeText),
        sites: mkDir(sites),
        ".local": mkDir({ bin: mkDir({ oksh: mkFile("\x7fELF") }) }),
        ".config": mkDir({
          foot: mkDir({
            "foot.ini": mkFile(
              "font=Source Code Pro:size=10\npad=18x10\nresize-by-cells=no\n\n[cursor]\nstyle=underline",
            ),
          }),
          dwl: mkDir({
            "config.h": mkFile(
              '/* dwl 0.9, patched: 3-layer borders, rule geometry */\nstatic const int sloppyfocus = 1;\nstatic const unsigned int borderpx = 2;\nstatic const char *termcmd[] = { "foot", NULL };\nstatic const char *menucmd[] = { "rofi", "-show", "drun", NULL };',
            ),
          }),
          yazi: mkDir({ "yazi.toml": mkFile("[mgr]\nratio = [1, 4, 3]\nshow_hidden = false\nsort_dir_first = true") }),
          rofi: mkDir({ "config.rasi": mkFile('configuration {\n  modi: "drun";\n  font: "Source Code Pro 10";\n}') }),
        }),
        ".kshrc": mkFile("export PS1='\\w \\$ '\nalias ll='ls -l'"),
        ".profile": mkFile("export ENV=$HOME/.kshrc"),
      }),
    }),
    proc: mkDir({
      cpuinfo: mkFile("model name\t: Intel(R) Core(TM) i5-2520M CPU @ 2.50GHz"),
      version: mkFile("Linux version 6.18.66-0-lts (buildozer@build-3-24-x86_64) #1-Alpine SMP PREEMPT_DYNAMIC"),
    }),
    root: mkDir({}),
    tmp: mkDir({}),
    usr: mkDir({ bin: mkDir(ubins), share: mkDir({ doc: mkDir({ onl: mkDir({ "help.txt": mkFile(helpText) }) }) }) }),
    var: mkDir({ log: mkDir({}) }),
  });
  const homePath = ["home", "owain"];
  const envVars = {
    USER: "owain",
    HOME: "/home/owain",
    SHELL: shellPath,
    HOSTNAME: "onl",
    TERM: "foot",
    LANG: "en_GB.UTF-8",
    EDITOR: "vim",
    PATH: "/home/owain/.local/bin:/usr/local/bin:/usr/bin:/bin",
  };

  // per terminal shell state
  let lines = [],
    input = "",
    hist = [],
    hi = 0,
    status = 0,
    cwd = homePath.slice(),
    oldpwd = homePath.slice(),
    T = null;
  const bind = t => {
    T = t;
    ({ lines, input, hist, hi, status, cwd, oldpwd } = t);
  };
  const unbind = () => {
    if (T) Object.assign(T, { lines, input, hist, hi, status, cwd, oldpwd });
  };

  const parse = p => {
    let parts = p.startsWith("/") ? [] : p.startsWith("~") ? homePath.slice() : cwd.slice();
    for (const s of p.replace(/^~/, "").split("/")) {
      if (!s || s === ".") continue;
      if (s === "..") parts.pop();
      else parts.push(s);
    }
    return parts;
  };
  const get = parts => {
    let n = rootDir;
    for (const s of parts) {
      if (!n.d || !n.d[s]) return null;
      n = n.d[s];
    }
    return n;
  };
  const resolve = p => {
    const parts = parse(p);
    const n = get(parts);
    return n ? { n, parts } : null;
  };
  const writable = parts => (parts[0] === "home" && parts[1] === "owain") || parts[0] === "tmp";
  const pathStr = parts => {
    const s = "/" + parts.join("/");
    return s === "/home/owain" || s.startsWith("/home/owain/") ? "~" + s.slice(11) : s;
  };
  const base = p => p.replace(/\/+$/, "").split("/").pop();
  const writeFile = (p, text, append) => {
    const parts = parse(p),
      name = parts.pop(),
      dir = get(parts);
    if (!dir || !dir.d) return "can't create " + p + ": nonexistent directory";
    if (!writable(parts.concat(name))) return "can't create " + p + ": Permission denied";
    const ex = dir.d[name];
    if (ex && ex.d) return "can't create " + p + ": Is a directory";
    dir.d[name] = { f: (append && ex && ex.f !== undefined && ex.f !== "" ? ex.f + "\n" : "") + text, t: Date.now() };
    return null;
  };
  const size = n => (n.d ? 4096 : n.l ? n.l.length : new Blob([n.f]).size);
  const tsize = n => (n.d ? Object.values(n.d).reduce((s, c) => s + tsize(c), 4096) : size(n));
  const mdate = t => {
    const d = new Date(t).toString().split(" ");
    return d[1] + " " + pad(+d[2], 2) + " " + d[4].slice(0, 5);
  };
  const human = b => (b < 1024 ? String(b) : (b / 1024).toFixed(1) + "K");
  const perms = n =>
    n.d ? "drwxr-xr-x" : n.l ? "lrwxrwxrwx" : n.f && n.f.startsWith("\x7fELF") ? "-rwxr-xr-x" : "-rw-r--r--";

  // fastfetch
  let mem = 725996,
    load = [0.01, 0.09, 0.21],
    batLevel = null,
    batCharging = true;
  const logo = [
    "",
    "     /\\ /\\",
    "    // \\  \\",
    "   //   \\  \\",
    "  ///    \\  \\",
    "  //      \\  \\",
    "           \\",
  ];
  const fetchOut = () => {
    const info = [
      '<b class="c">owain</b>@<b class="c">onl</b>',
      '<span class="k">---------</span>',
      '<b class="c">OS</b> -> Alpine Linux v3.24 x86_64',
      '<b class="c">Host</b> -> 4291AY9 (ThinkPad X220)',
      '<b class="c">Kernel</b> -> Linux 6.18.66-0-lts',
      '<b class="c">Packages</b> -> 279 (apk)',
      '<b class="c">WM</b> -> dwl (Wayland)',
      '<b class="c">Memory</b> -> ' + (mem / 2700).toFixed(2) + ' MiB / 15.51 GiB (<span class="gr">2%</span>)',
      '<b class="c">Disk</b> -> 811.68 MiB / 291.36 GiB (<span class="gr">0%</span>) - ext4',
      "",
      ["#000", "#a32929", "#337a3a", "#bd8c2b", "#000088", "#7d25ba", "#3399ff", "#aaa"]
        .map(c => '<i class="sw" style="background:' + c + '"></i>')
        .join(""),
      ["#292929", "#d93434", "#439c4c", "#e6c600", "#3939e6", "#c738ff", "#38ebff", "#fff"]
        .map(c => '<i class="sw" style="background:' + c + '"></i>')
        .join(""),
    ];
    return info.map((s, i) => '<span class="lg">' + rpad(logo[i] || "", 17) + "</span>" + s);
  };

  // maths for expr and bc
  const calc = src => {
    const t = src.replace(/\s+/g, "");
    let i = 0;
    const num = () => {
      if (t[i] === "(") {
        i++;
        const v = sum();
        if (t[i++] !== ")") throw "syntax error";
        return v;
      }
      if (t[i] === "-") {
        i++;
        return -num();
      }
      if (t[i] === "+") {
        i++;
        return num();
      }
      const m = /^\d+/.exec(t.slice(i));
      if (!m) throw "syntax error";
      i += m[0].length;
      return +m[0];
    };
    const prod = () => {
      let v = num();
      while ("*/%".includes(t[i]) && t[i]) {
        const o = t[i++],
          r = num();
        if (o !== "*" && r === 0) throw "divide by zero";
        v = o === "*" ? v * r : o === "/" ? Math.trunc(v / r) : v % r;
      }
      return v;
    };
    const sum = () => {
      let v = prod();
      while (t[i] === "+" || t[i] === "-") {
        const o = t[i++],
          r = prod();
        v = o === "+" ? v + r : v - r;
      }
      return v;
    };
    if (!t) throw "syntax error";
    const v = sum();
    if (i < t.length) throw "syntax error";
    return v;
  };

  // shell commands
  const prompt = () => pathStr(cwd) + " $ ";
  const aliases = {
    ll: "ls -l",
    la: "ls -la",
    l: "ls -1",
    vi: "vim",
    nvim: "vim",
    nano: "vim",
    more: "cat",
    less: "cat",
    neofetch: "fastfetch",
    htop: "top",
    btop: "top",
    "xdg-open": "open",
    r: "fc -s",
    ".": "true",
    source: "true",
  };
  const manPages = {
    about: "open about.md in vim",
    open: "open a site: open gentoo.lol. sites live in ~/sites",
    search: "search the web: search alpine linux",
    foot: "open a new terminal (or alt+enter)",
    rofi: "open the launcher (or alt+p)",
    yazi: "file manager. j k move, h l parent / open, enter opens, . hidden, q quits",
    top: "process monitor. q quits",
    fastfetch: "system info",
    vim: "edit text. i to type, esc then :wq to save and quit. :help for more",
    ls: "list directory contents. -l long, -a all, -1 one per line, -h human sizes, -r reverse",
    cd: "change directory. cd - goes back",
    cat: "print files. -n numbers lines",
    grep: "search text. -i ignore case, -v invert, -n line numbers, -c count",
    find: "find files: find . -name '*.txt'",
    tree: "show a directory tree",
    du: "disk usage. -s summary, -h human sizes",
    cut: "cut -d DELIM -f N, or cut -c N-M",
    tr: "tr SET1 SET2, or tr -d SET. ranges like a-z work",
    expr: "expr 6 * 7",
    bc: "echo 2+2 | bc",
  };
  const words = s => {
    const out = [];
    s.replace(/"([^"]*)"|'([^']*)'|(\S+)/g, (m, a, b, c) => {
      out.push(a !== undefined ? a : b !== undefined ? b : c);
    });
    return out;
  };
  // glob matching
  const glob = pat => {
    const abs = pat.startsWith("/"),
      home = /^~(\/|$)/.test(pat);
    let cands = [[abs ? "/" : home ? "~" : "", abs ? [] : home ? homePath.slice() : cwd.slice()]];
    for (const seg of pat.replace(/^~/, "").split("/").filter(Boolean)) {
      const next = [];
      for (const [pre, parts] of cands) {
        const n = get(parts);
        if (!n || !n.d) continue;
        const join = k => (!pre ? k : pre.endsWith("/") ? pre + k : pre + "/" + k);
        if (!/[*?[]/.test(seg)) {
          if (seg === "..") next.push([join(seg), parts.slice(0, -1)]);
          else if (seg === ".") next.push([join(seg), parts]);
          else if (n.d[seg]) next.push([join(seg), parts.concat(seg)]);
          continue;
        }
        let re;
        try {
          re = new RegExp(
            "^" +
              seg
                .replace(/[.+^${}()|\\]/g, "\\$&")
                .replace(/\*/g, ".*")
                .replace(/\?/g, ".") +
              "$",
          );
        } catch {
          return [pat];
        }
        Object.keys(n.d)
          .sort()
          .forEach(k => {
            if (re.test(k) && (seg.startsWith(".") || !k.startsWith("."))) next.push([join(k), parts.concat(k)]);
          });
      }
      cands = next;
    }
    return cands.length ? cands.map(c => c[0]) : [pat];
  };
  const argv = s => {
    const out = [];
    s.replace(/"([^"]*)"|'([^']*)'|(\S+)/g, (m, a, b, c) => {
      if (c !== undefined && /[*?[]/.test(c)) out.push(...glob(c));
      else out.push(a !== undefined ? a : b !== undefined ? b : c);
    });
    return out;
  };
  const expand = s =>
    s
      .replace(/\$\(\((.*?)\)\)/g, (m, e) => {
        try {
          return String(calc(expand(e)));
        } catch (x) {
          return "0";
        }
      })
      .replace(/\$\(([^()]*)\)/g, (m, c) => {
        const sv = status;
        const r = runPipe(c).map(plain).join(" ").trim();
        status = sv;
        return r;
      })
      .replace(/\$\?/g, () => status)
      .replace(/\$\$/g, "16590")
      .replace(/\$(\w+)|\$\{(\w+)\}/g, (m, a, b) => {
        const k = a || b;
        return k === "PWD" ? "/" + cwd.join("/") : k === "0" ? shellPath : envVars[k] || "";
      });
  const opts = (args, takes = "") => {
    const f = {},
      rest = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (/^-\w/.test(a) && !/^-\d+$/.test(a)) {
        for (let j = 1; j < a.length; j++) {
          const ch = a[j];
          if (takes.includes(ch)) {
            f[ch] = a.slice(j + 1) || args[++i];
            break;
          }
          f[ch] = true;
        }
      } else if (/^-\d+$/.test(a)) f.n = a.slice(1);
      else rest.push(a);
    }
    return [f, rest];
  };
  const readIn = (paths, stdin, cmd) => {
    if (!paths.length) return { text: stdin || [], err: [] };
    const text = [],
      err = [];
    for (const p of paths) {
      const r = resolve(p);
      if (!r) err.push(cmd + ": " + esc(p) + ": No such file or directory");
      else if (r.n.d) err.push(cmd + ": " + esc(p) + ": Is a directory");
      else text.push(...(r.n.l || r.n.f).split("\n"));
    }
    return { text, err };
  };
  const expandSet = s =>
    s.replace(/(.)-(.)/g, (m, a, b) => {
      let o = "";
      for (let c = a.charCodeAt(0); c <= b.charCodeAt(0); c++) o += String.fromCharCode(c);
      return o;
    });
  const b64 = {
    enc: s => btoa(String.fromCharCode(...new TextEncoder().encode(s))),
    dec: s => new TextDecoder().decode(Uint8Array.from(atob(s.trim()), c => c.charCodeAt(0))),
  };
  const builtins = [
    "cd",
    "pwd",
    "echo",
    "print",
    "export",
    "history",
    "type",
    "whence",
    "exit",
    "alias",
    "true",
    "false",
    "kill",
    "fc",
  ];
  const commands = {
    help: () => [
      "files    ls cd pwd cat head tail wc grep sort find tree du",
      "text     cut tr rev tac nl uniq tee base64 expr bc",
      "edit     vim touch mkdir rm mv cp, echo hi > file",
      "system   fastfetch top ps free df lsblk ip sensors acpi",
      "apps     foot yazi rofi vim top",
      "web      about, open SITE, search TEXT",
      "shell    | > >> && || ; $VAR $((1+2)) $(cmd), tab",
      "keys     alt+p launcher, alt+enter terminal,",
      "         alt+shift+c close, alt+1-9 workspaces",
      "more     man CMD, or :help in vim",
    ],
    about: () => {
      vimOpen("~/about.md", "about.md");
      return [];
    },
    ls: args => {
      const [f, rest] = opts(args),
        outl = [],
        items = rest.length ? rest : ["."];
      const fmt = (name, n) => {
        const nm = n.d
          ? '<span class="dir">' + esc(name) + "</span>"
          : n.l
            ? '<span class="ln">' + link(n.l, name) + "</span>"
            : esc(name);
        if (!f.l) return nm;
        const sz = size(n);
        return (
          perms(n) +
          " " +
          pad(n.d ? Object.keys(n.d).length + 2 : 1, 4) +
          " owain    owain    " +
          pad(f.h ? human(sz) : sz, 8) +
          " " +
          mdate(n.t || now) +
          " " +
          nm +
          (n.l ? " -> " + esc(n.l) : "")
        );
      };
      items.forEach((p, idx) => {
        const r = resolve(p);
        if (!r) {
          outl.push("ls: " + esc(p) + ": No such file or directory");
          status = 1;
          return;
        }
        if (!r.n.d) {
          outl.push(fmt(p, r.n));
          return;
        }
        if (items.length > 1) {
          if (idx) outl.push("");
          outl.push(esc(p) + ":");
        }
        let names = Object.keys(r.n.d)
          .filter(k => f.a || f.A || !k.startsWith("."))
          .sort();
        if (f.r) names.reverse();
        const ent = names.map(k => [k, r.n.d[k]]);
        if (f.a) ent.unshift([".", r.n], ["..", get(r.parts.slice(0, -1)) || r.n]);
        if (f.l) {
          outl.push("total " + ent.length * 4);
          ent.forEach(([k, n]) => outl.push(fmt(k, n)));
        } else if (f["1"]) ent.forEach(([k, n]) => outl.push(fmt(k, n)));
        else if (ent.length) outl.push(ent.map(([k, n]) => fmt(k, n)).join("  "));
      });
      return outl;
    },
    cd: args => {
      const p = args[0] === "-" ? "/" + oldpwd.join("/") : args[0] || "~",
        r = resolve(p);
      if (!r) {
        status = 1;
        return [shellPath + ": cd: " + esc(p) + " - No such file or directory"];
      }
      if (!r.n.d) {
        status = 1;
        return [shellPath + ": cd: " + esc(p) + " - Not a directory"];
      }
      oldpwd = cwd;
      cwd = r.parts;
      return args[0] === "-" ? [esc("/" + cwd.join("/"))] : [];
    },
    pwd: () => ["/" + esc(cwd.join("/"))],
    cat: (args, stdin) => {
      const [f, rest] = opts(args),
        { text, err } = readIn(rest, stdin, "cat");
      if (err.length) status = 1;
      return err.concat(text.map((l, i) => (f.n ? pad(i + 1, 6) + "  " : "") + linkify(l)));
    },
    head: (args, stdin) => {
      const [f, rest] = opts(args, "n"),
        { text, err } = readIn(rest, stdin, "head");
      return err.concat(text.slice(0, +(f.n || 10)).map(esc));
    },
    tail: (args, stdin) => {
      const [f, rest] = opts(args, "n"),
        { text, err } = readIn(rest, stdin, "tail");
      return err.concat(text.slice(-+(f.n || 10)).map(esc));
    },
    wc: (args, stdin) => {
      const [f, rest] = opts(args),
        { text, err } = readIn(rest, stdin, "wc");
      const l = text.length,
        w = text.join(" ").split(/\s+/).filter(Boolean).length,
        c = new Blob([text.join("\n") + "\n"]).size;
      const pick =
        f.l || f.w || f.c ? [f.l && l, f.w && w, f.c && c].filter(x => x !== false && x !== undefined) : [l, w, c];
      return err.concat([pick.map(x => pad(x, 7)).join(" ") + (rest.length ? " " + esc(rest.join(" ")) : "")]);
    },
    grep: (args, stdin) => {
      const [f, rest] = opts(args),
        pat = rest.shift();
      if (pat === undefined) {
        status = 2;
        return ["usage: grep [-ivnc] PATTERN [FILE]..."];
      }
      let re;
      try {
        re = new RegExp(pat, f.i ? "i" : "");
      } catch {
        re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), f.i ? "i" : "");
      }
      const { text, err } = readIn(rest, stdin, "grep");
      const hits = text.map((l, i) => [l, i]).filter(([l]) => re.test(l) !== !!f.v);
      status = hits.length ? 0 : 1;
      if (f.c) return err.concat([String(hits.length)]);
      return err.concat(hits.map(([l, i]) => (f.n ? i + 1 + ":" : "") + esc(l)));
    },
    sort: (args, stdin) => {
      const [f, rest] = opts(args),
        { text, err } = readIn(rest, stdin, "sort");
      const s = text.slice().sort(f.n ? (a, b) => parseFloat(a) - parseFloat(b) : undefined);
      if (f.r) s.reverse();
      return err.concat((f.u ? s.filter((l, i) => l !== s[i - 1]) : s).map(esc));
    },
    uniq: (args, stdin) => {
      const [f, rest] = opts(args),
        { text } = readIn(rest, stdin, "uniq");
      const g = [];
      text.forEach(l => {
        if (g.length && g[g.length - 1][0] === l) g[g.length - 1][1]++;
        else g.push([l, 1]);
      });
      return g.map(([l, n]) => (f.c ? pad(n, 7) + " " : "") + esc(l));
    },
    rev: (args, stdin) => readIn(args, stdin, "rev").text.map(l => esc([...l].reverse().join(""))),
    tac: (args, stdin) => readIn(args, stdin, "tac").text.slice().reverse().map(esc),
    nl: (args, stdin) => {
      let n = 0;
      return readIn(args, stdin, "nl").text.map(l => (l.trim() ? pad(++n, 6) + "  " + esc(l) : ""));
    },
    cut: (args, stdin) => {
      const [f, rest] = opts(args, "dfc"),
        { text, err } = readIn(rest, stdin, "cut");
      const range = spec => {
        const want = new Set();
        String(spec)
          .split(",")
          .forEach(p => {
            const [a, b] = p.split("-");
            const lo = +a || 1,
              hi = p.includes("-") ? +b || 9999 : lo;
            for (let i = lo; i <= hi && i < 10000; i++) want.add(i);
          });
        return want;
      };
      if (f.c) {
        const w = range(f.c);
        return err.concat(text.map(l => esc([...l].filter((c, i) => w.has(i + 1)).join(""))));
      }
      if (!f.f) {
        status = 1;
        return ["cut: expected a list of bytes, characters, or fields"];
      }
      const d = f.d === undefined ? "\t" : f.d,
        w = range(f.f);
      return err.concat(
        text.map(l =>
          esc(
            l
              .split(d)
              .filter((x, i) => w.has(i + 1))
              .join(d),
          ),
        ),
      );
    },
    tr: (args, stdin) => {
      const [f, rest] = opts(args),
        text = (stdin || []).join("\n");
      if (f.d) {
        const set = expandSet(rest[0] || "");
        return [...text]
          .filter(c => !set.includes(c))
          .join("")
          .split("\n")
          .map(esc);
      }
      const a = expandSet(rest[0] || ""),
        b = expandSet(rest[1] || "");
      if (!b) {
        status = 1;
        return ["tr: missing operand"];
      }
      return [...text]
        .map(c => {
          const i = a.indexOf(c);
          return i < 0 ? c : b[Math.min(i, b.length - 1)];
        })
        .join("")
        .split("\n")
        .map(esc);
    },
    tee: (args, stdin) => {
      const [f, rest] = opts(args),
        text = stdin || [];
      rest.forEach(p => {
        const e = writeFile(p, text.join("\n"), f.a);
        if (e) lines.push("tee: " + esc(e));
      });
      return text.map(esc);
    },
    base64: (args, stdin) => {
      const [f, rest] = opts(args),
        { text } = readIn(rest, stdin, "base64");
      try {
        return (f.d ? b64.dec(text.join("")) : b64.enc(text.join("\n") + "\n")).split("\n").map(esc);
      } catch {
        status = 1;
        return ["base64: invalid input"];
      }
    },
    expr: args => {
      try {
        return [String(calc(args.join(" ")))];
      } catch (e) {
        status = 2;
        return ["expr: " + e];
      }
    },
    bc: (args, stdin) =>
      (stdin || [])
        .filter(l => l.trim())
        .map(l => {
          try {
            return String(calc(l));
          } catch (e) {
            return e === "divide by zero" ? "Runtime error: Divide by zero" : "(standard_in) 1: syntax error";
          }
        }),
    echo: args => {
      const [f, rest] = opts(args);
      let s = rest.join(" ");
      if (f.e) s = s.replace(/\\n/g, "\n").replace(/\\t/g, "    ");
      return s.split("\n").map(esc);
    },
    print: args => commands.echo(args),
    printf: args => [esc((args[0] || "").replace(/\\n/g, "\n").replace(/%s/g, () => args.splice(1, 1)[0] || ""))],
    touch: args => {
      const outl = [];
      for (const p of args) {
        const r = resolve(p);
        if (r) {
          if (writable(r.parts)) r.n.t = Date.now();
          continue;
        }
        const e = writeFile(p, "");
        if (e) {
          outl.push("touch: " + esc(e));
          status = 1;
        }
      }
      return outl;
    },
    mkdir: args => {
      const [f, rest] = opts(args),
        outl = [];
      for (const p of rest) {
        const parts = parse(p);
        let n = rootDir;
        if (!writable(parts)) {
          outl.push("mkdir: can't create directory '" + esc(p) + "': Permission denied");
          continue;
        }
        for (let i = 0; i < parts.length; i++) {
          const s = parts[i];
          if (!n.d[s]) {
            if (i < parts.length - 1 && !f.p) {
              outl.push("mkdir: can't create directory '" + esc(p) + "': No such file or directory");
              break;
            }
            n.d[s] = mkDir({});
          } else if (i === parts.length - 1 && !f.p) {
            outl.push("mkdir: can't create directory '" + esc(p) + "': File exists");
            break;
          }
          n = n.d[s];
          if (!n.d) break;
        }
      }
      return outl;
    },
    rm: args => {
      const [f, rest] = opts(args),
        outl = [];
      if (!rest.length) {
        status = 1;
        return f.f ? [] : ["BusyBox v1.37.0 multi-call binary.", "", "Usage: rm [-irf] FILE..."];
      }
      for (const p of rest) {
        if (!parse(p).length) {
          outl.push("rm: can't remove '" + esc(p) + "': Permission denied");
          status = 1;
          continue;
        }
        const parts = parse(p),
          name = parts.pop(),
          dir = get(parts),
          n = dir && dir.d && dir.d[name];
        if (!n) {
          if (!f.f) outl.push("rm: can't remove '" + esc(p) + "': No such file or directory");
          continue;
        }
        if (!writable(parts.concat(name)) || !name) {
          outl.push("rm: can't remove '" + esc(p) + "': Permission denied");
          continue;
        }
        if (n.d && !f.r && !f.R) {
          outl.push("rm: '" + esc(p) + "' is a directory");
          continue;
        }
        delete dir.d[name];
      }
      return outl;
    },
    rmdir: args =>
      args
        .map(p => {
          const parts = parse(p),
            name = parts.pop(),
            dir = get(parts),
            n = dir && dir.d && dir.d[name];
          if (!n || !n.d) return "rmdir: '" + esc(p) + "': No such file or directory";
          if (Object.keys(n.d).length) return "rmdir: '" + esc(p) + "': Directory not empty";
          if (!writable(parts)) return "rmdir: '" + esc(p) + "': Permission denied";
          delete dir.d[name];
          return null;
        })
        .filter(Boolean),
    mv: args => move(args, true),
    cp: args => move(args, false),
    chmod: args =>
      args
        .slice(1)
        .map(p => {
          const r = resolve(p);
          return !r
            ? "chmod: " + esc(p) + ": No such file or directory"
            : writable(r.parts)
              ? null
              : "chmod: " + esc(p) + ": Operation not permitted";
        })
        .filter(Boolean),
    find: args => {
      const start = args[0] && !args[0].startsWith("-") ? args[0] : ".";
      const ni = args.indexOf("-name"),
        pat = ni >= 0 ? args[ni + 1] : null,
        ti = args.indexOf("-type"),
        ty = ti >= 0 ? args[ti + 1] : null;
      const re = pat
        ? new RegExp(
            "^" +
              pat
                .replace(/[.+^${}()|[\]\\]/g, "\\$&")
                .replace(/\*/g, ".*")
                .replace(/\?/g, ".") +
              "$",
          )
        : null;
      const r = resolve(start);
      if (!r) return ["find: " + esc(start) + ": No such file or directory"];
      const outl = [],
        walk = (n, p, name) => {
          if ((!re || re.test(name)) && (!ty || (ty === "d") === !!n.d)) outl.push(esc(p));
          if (n.d)
            Object.keys(n.d)
              .sort()
              .forEach(k => walk(n.d[k], p.replace(/\/$/, "") + "/" + k, k));
        };
      walk(r.n, start, base(start));
      return outl;
    },
    tree: args => {
      const [f, rest] = opts(args),
        p = rest[0] || ".",
        r = resolve(p);
      if (!r || !r.n.d) return [esc(p) + " [error opening dir]"];
      const outl = ['<span class="dir">' + esc(p) + "</span>"];
      let nd = 0,
        nf = 0;
      const walk = (n, pre) => {
        const ks = Object.keys(n.d)
          .filter(k => f.a || !k.startsWith("."))
          .sort();
        ks.forEach((k, i) => {
          const c = n.d[k],
            last = i === ks.length - 1;
          outl.push(
            pre +
              (last ? "└── " : "├── ") +
              (c.d
                ? '<span class="dir">' + esc(k) + "</span>"
                : c.l
                  ? '<span class="ln">' + link(c.l, k) + "</span>"
                  : esc(k)),
          );
          if (c.d) {
            nd++;
            walk(c, pre + (last ? "    " : "│   "));
          } else nf++;
        });
      };
      walk(r.n, "");
      outl.push("", nd + " directories, " + nf + " files");
      return outl;
    },
    du: args => {
      const [f, rest] = opts(args),
        items = rest.length ? rest : ["."],
        outl = [];
      const fmt = b =>
        f.h
          ? b < 1048576
            ? Math.ceil(b / 1024) + ".0K"
            : (b / 1048576).toFixed(1) + "M"
          : String(Math.ceil(b / 1024));
      for (const p of items) {
        const r = resolve(p);
        if (!r) {
          outl.push("du: " + esc(p) + ": No such file or directory");
          continue;
        }
        if (!f.s && r.n.d) {
          const walk = (n, q) => {
            Object.keys(n.d)
              .sort()
              .forEach(k => {
                if (n.d[k].d) walk(n.d[k], q.replace(/\/$/, "") + "/" + k);
              });
            outl.push(rpad(fmt(tsize(n)), 8) + esc(q));
          };
          walk(r.n, p);
        } else outl.push(rpad(fmt(tsize(r.n)), 8) + esc(p));
      }
      return outl;
    },
    file: args =>
      args.map(p => {
        const r = resolve(p);
        return (
          esc(p) +
          ": " +
          (!r
            ? "cannot open"
            : r.n.d
              ? "directory"
              : r.n.l
                ? "symbolic link to " + esc(r.n.l)
                : r.n.f.startsWith("\x7fELF")
                  ? "ELF 64-bit LSB pie executable, x86-64, stripped"
                  : r.n.f
                    ? "ASCII text"
                    : "empty")
        );
      }),
    basename: args => [esc(base(args[0] || ""))],
    dirname: args => [esc((args[0] || ".").replace(/\/[^/]*$/, "") || "/")],
    clear: () => {
      lines = [];
      return [];
    },
    whoami: () => ["owain"],
    hostname: () => ["onl"],
    id: () => ["uid=1000(owain) gid=1000(owain) groups=1000(owain),10(wheel),18(audio),27(video),28(input)"],
    groups: () => ["owain wheel audio video input"],
    uname: args => {
      const [f] = opts(args);
      const p = {
        s: "Linux",
        n: "onl",
        r: "6.18.66-0-lts",
        v: "#1-Alpine SMP PREEMPT_DYNAMIC",
        m: "x86_64",
        o: "Linux",
      };
      if (f.a) return [Object.values(p).join(" ")];
      const k = Object.keys(p).filter(x => f[x]);
      return [(k.length ? k : ["s"]).map(x => p[x]).join(" ")];
    },
    date: () => {
      const d = new Date().toString().split(" ");
      return [d[0] + " " + d[1] + " " + pad(+d[2], 2) + " " + d[4] + " " + (d[5] || "").slice(0, 3) + " " + d[3]];
    },
    cal: () => {
      const n = new Date(),
        y = n.getFullYear(),
        m = n.getMonth(),
        first = new Date(y, m, 1).getDay(),
        days = new Date(y, m + 1, 0).getDate();
      const title = n.toLocaleString("en", { month: "long" }) + " " + y,
        outl = [" ".repeat(Math.floor((20 - title.length) / 2)) + title, "Su Mo Tu We Th Fr Sa"];
      let row = "   ".repeat(first);
      for (let d = 1; d <= days; d++) {
        row += (d === n.getDate() ? '<span class="hd">' + pad(d, 2) + "</span>" : pad(d, 2)) + " ";
        if ((first + d) % 7 === 0) {
          outl.push(row.trimEnd());
          row = "";
        }
      }
      if (row) outl.push(row.trimEnd());
      return outl;
    },
    uptime: () => [
      " " +
        new Date().toTimeString().slice(0, 8) +
        " up " +
        Math.floor((Date.now() - t0) / 60000) +
        " min,  1 user,  load average: " +
        load.map(x => x.toFixed(2)).join(", "),
    ],
    w: () => commands.uptime().concat(["USER     TTY        IDLE   WHAT", "owain    tty1       0.00s  dwl"]),
    who: () => ["owain    tty1         " + new Date(t0).toISOString().slice(0, 16).replace("T", " ")],
    free: args => {
      const [f] = opts(args),
        k = 16262136,
        u = mem,
        sh = 18892,
        bc = 407610,
        fr = k - u - bc,
        sw = 4194300;
      const v = x =>
        f.m
          ? Math.round(x / 1024)
          : f.h
            ? x / 1048576 > 1
              ? (x / 1048576).toFixed(1) + "G"
              : Math.round(x / 1024) + "M"
            : x;
      return [
        "              total        used        free      shared  buff/cache   available",
        "Mem:" + [k, u, fr, sh, bc, k - u].map(x => pad(v(x), 12)).join(""),
        "Swap:" +
          [sw, 0, sw]
            .map(x => pad(v(x), 12))
            .join("")
            .slice(1),
      ];
    },
    df: args => {
      const [f] = opts(args),
        h = !!f.h;
      return [
        "Filesystem" +
          (h
            ? "                Size      Used Available Use% Mounted on"
            : "           1K-blocks      Used Available Use% Mounted on"),
        "/dev/sda3" +
          (h
            ? pad("291.4G", 22) + pad("811.7M", 10) + pad("275.7G", 10)
            : pad("305506488", 20) + pad("831180", 10) + pad("289105692", 10)) +
          "   0% /",
        "/dev/sda1" +
          (h
            ? pad("288.8M", 22) + pad("31.2M", 10) + pad("236.3M", 10)
            : pad("295775", 20) + pad("31949", 10) + pad("241970", 10)) +
          "  12% /boot",
        "tmpfs" +
          (h
            ? pad("7.8G", 26) + pad("0", 10) + pad("7.8G", 10)
            : pad("8131068", 24) + pad("0", 10) + pad("8131068", 10)) +
          "   0% /tmp",
      ];
    },
    lsblk: () => [
      "NAME   MAJ:MIN RM   SIZE RO TYPE MOUNTPOINTS",
      "sda      8:0    0 298.1G  0 disk",
      "├─sda1   8:1    0   300M  0 part /boot",
      "├─sda2   8:2    0     4G  0 part [SWAP]",
      "└─sda3   8:3    0 293.8G  0 part /",
    ],
    lscpu: () => [
      "Architecture:         x86_64",
      "CPU(s):               4",
      "Vendor ID:            GenuineIntel",
      "Model name:           Intel(R) Core(TM) i5-2520M CPU @ 2.50GHz",
      "Thread(s) per core:   2",
      "Core(s) per socket:   2",
      "CPU max MHz:          3200.0000",
      "CPU min MHz:          800.0000",
    ],
    ip: args => {
      const c = (args.filter(a => !a.startsWith("-"))[0] || "").toLowerCase();
      if (/^r/.test(c))
        return [
          "default via 192.168.1.1 dev wlan0  metric 303",
          "192.168.1.0/24 dev wlan0 scope link  src 192.168.1.23",
        ];
      if (/^(a|addr|address|l|link)$/.test(c))
        return [
          "1: lo: &lt;LOOPBACK,UP,LOWER_UP&gt; mtu 65536 qdisc noqueue state UNKNOWN",
          "    inet 127.0.0.1/8 scope host lo",
          "2: eth0: &lt;NO-CARRIER,BROADCAST,MULTICAST,UP&gt; mtu 1500 state DOWN",
          "3: wlan0: &lt;BROADCAST,MULTICAST,UP,LOWER_UP&gt; mtu 1500 state UP",
          "    inet 192.168.1.23/24 brd 192.168.1.255 scope global wlan0",
        ];
      status = 1;
      return ["Usage: ip [OPTIONS] address|route|link"];
    },
    sensors: () => {
      const t = 44 + Math.round(load[0] * 10) + Math.floor(Math.random() * 3),
        d = x => "+" + x.toFixed(1) + "°C  (high = +86.0°C, crit = +100.0°C)";
      return [
        "coretemp-isa-0000",
        "Adapter: ISA adapter",
        "Package id 0:  " + d(t + 2),
        "Core 0:        " + d(t),
        "Core 1:        " + d(t + 1),
        "",
        "thinkpad-isa-0000",
        "Adapter: ISA adapter",
        "fan1:        " + (2100 + Math.floor(Math.random() * 300)) + " RPM",
      ];
    },
    acpi: () => {
      const l = batLevel === null ? 100 : batLevel;
      return ["Battery 0: " + (l >= 100 ? "Full" : batCharging ? "Charging" : "Discharging") + ", " + l + "%"];
    },
    brightnessctl: () => [
      "Device 'intel_backlight' of class 'backlight':",
      "\tCurrent brightness: 4437 (100%)",
      "\tMax brightness: 4437",
    ],
    wpctl: () => ["Volume: 0.40"],
    dmesg: () => {
      status = 1;
      return ["dmesg: klogctl: Operation not permitted"];
    },
    ps: () =>
      ["PID   USER     TIME  COMMAND"].concat(
        procs
          .slice()
          .sort((a, b) => a.pid - b.pid)
          .map(
            p =>
              rpad(p.pid, 5) +
              " " +
              rpad(p.user, 8) +
              " " +
              pad(Math.floor(p.pid / 3000) + ":" + pad(p.pid % 60, 2).replace(/ /g, "0"), 5) +
              " " +
              (p.u ? link(p.u, p.cmd) : esc(p.cmd)),
          ),
      ),
    kill: args => {
      status = 1;
      return [
        args.length
          ? shellPath + ": kill: " + esc(args[args.length - 1]) + ": Operation not permitted"
          : shellPath + ": kill: usage: kill [-s signame | -signum | -signame] {job | pid | pgrp} ...",
      ];
    },
    env: () =>
      Object.entries(envVars)
        .map(([k, v]) => esc(k + "=" + v))
        .concat(["PWD=/" + esc(cwd.join("/"))]),
    printenv: args => (args.length ? args.map(k => esc(envVars[k] || "")) : commands.env()),
    export: args => {
      args.forEach(a => {
        const m = a.match(/^(\w+)=(.*)$/);
        if (m) envVars[m[1]] = m[2];
      });
      return [];
    },
    which: args =>
      args
        .map(c =>
          c === "oksh" ? shellPath : aliases[c] || commands[c] ? esc((bins[c] ? "/bin/" : "/usr/bin/") + c) : null,
        )
        .filter(Boolean),
    type: args =>
      args.map(c =>
        aliases[c]
          ? esc(c + " is an alias for '" + aliases[c] + "'")
          : builtins.includes(c)
            ? esc(c + " is a shell builtin")
            : commands[c]
              ? esc(c + " is " + (bins[c] ? "/bin/" : "/usr/bin/") + c)
              : esc(c + " not found"),
      ),
    whence: args =>
      args
        .map(c =>
          aliases[c]
            ? esc(aliases[c])
            : builtins.includes(c)
              ? esc(c)
              : commands[c]
                ? esc((bins[c] ? "/bin/" : "/usr/bin/") + c)
                : null,
        )
        .filter(Boolean),
    alias: () => Object.entries(aliases).map(([k, v]) => esc(k + "='" + v + "'")),
    man: args => {
      const c = args[0];
      if (!c) return ["What manual page do you want?"];
      return manPages[c]
        ? [esc(c + " - " + manPages[c])]
        : commands[c]
          ? [esc(c + ": see help")]
          : ["No manual entry for " + esc(c)];
    },
    history: args => {
      if (args[0] === "-c") {
        hist = [];
        return [];
      }
      return hist.map((h, i) => pad(i + 1, 5) + "  " + esc(h));
    },
    fc: () => [],
    fastfetch: () => fetchOut(),
    open: args => {
      const p = args[0] || "";
      const r = resolve(p) || resolve("~/sites/" + p);
      if (r && r.n.l) {
        go(r.n.l);
        return [];
      }
      if (/^https?:\/\//.test(p)) {
        go(p);
        return [];
      }
      status = 1;
      return [p ? "open: " + esc(p) + ": not a site (try: ls ~/sites)" : "usage: open SITE"];
    },
    search: args => {
      go(
        args.length
          ? links["search.owain.onl"] + "/search?q=" + encodeURIComponent(args.join(" "))
          : links["search.owain.onl"],
      );
      return [];
    },
    foot: () => {
      spawnTerm();
      return [];
    },
    rofi: () => {
      rofi(true);
      return [];
    },
    yazi: args => {
      const r = args[0] ? resolve(args[0]) : { n: get(cwd), parts: cwd.slice() };
      if (!r || !r.n.d) {
        status = 1;
        return ["yazi: " + esc(args[0]) + ": not a directory"];
      }
      if (sh) {
        const t = sh;
        yaziState.cwd = r.parts;
        fgStart(
          t,
          "yazi",
          k => {
            if (k === "q") {
              fgEnd(t);
              return true;
            }
            yHost = t;
            try {
              return yaziKey(k);
            } finally {
              yHost = null;
            }
          },
          yaziHTML,
        );
      } else openYazi(r.parts);
      return [];
    },
    top: () => {
      const t = sh;
      if (!t) {
        spawnTop();
        return [];
      }
      fgStart(
        t,
        "top",
        k => {
          if (k === "q" || k === "^C") {
            fgEnd(t);
            return true;
          }
          return false;
        },
        topHTML,
      );
      return [];
    },
    vim: args => {
      vimOpen(args[0]);
      return [];
    },
    git: args => {
      status = args.length ? 128 : 1;
      return [
        args.length
          ? "fatal: not a git repository (or any of the parent directories): .git"
          : "usage: git [-v | --version] [-h | --help] [-C &lt;path&gt;] &lt;command&gt; [&lt;args&gt;]",
      ];
    },
    exit: () => {
      const w = T && T.win;
      if (w) setTimeout(() => close(w));
      return [];
    },
    sleep: () => [],
    true: () => [],
    false: () => {
      status = 1;
      return [];
    },
    yes: args => Array(14).fill(esc(args.join(" ") || "y")),
    seq: args => {
      const a = args.map(Number),
        [s, e] = a.length > 1 ? [a[0], a[1]] : [1, a[0] || 1],
        out = [];
      for (let i = s; i <= e && out.length < 200; i++) out.push(String(i));
      return out;
    },
    sudo: () => {
      status = 127;
      return [shellPath + ": sudo: not found"];
    },
    doas: args => {
      status = 1;
      return [args[0] === "rm" && args.includes("/") ? "No." : "doas: Operation not permitted"];
    },
    su: () => {
      status = 1;
      return ["su: must be suid to work properly"];
    },
    apk: args =>
      args[0] === "info"
        ? [
            "alpine-base",
            "busybox",
            "dwl",
            "foot",
            "rofi",
            "yazi",
            "pipewire",
            "wireplumber",
            "fastfetch",
            "vim",
            "tailscale",
            "font-source-code-pro",
          ]
        : args[0] === "--version" || args[0] === "-V"
          ? ["apk-tools 3.0.0, compiled for x86_64."]
          : [
              "ERROR: Unable to lock database: Permission denied",
              "ERROR: Failed to open apk database: Permission denied",
            ],
    ping: args => [
      args[0]
        ? "ping: sendto: Network unreachable"
        : "BusyBox v1.37.0 multi-call binary.\n\nUsage: ping [OPTIONS] HOST",
    ],
    ssh: args => [
      "ssh: connect to host " + esc(args[args.length - 1] || "localhost") + " port 22: Network unreachable",
    ],
    curl: args => ["curl: (6) Could not resolve host: " + esc(args[args.length - 1] || "")],
    wget: args => ["wget: bad address '" + esc(args[args.length - 1] || "") + "'"],
    reboot: () => ["reboot: Operation not permitted"],
    poweroff: () => ["poweroff: Operation not permitted"],
    busybox: () => [
      "BusyBox v1.37.0 (2026-11-02 12:00:00 UTC) multi-call binary.",
      "Currently defined functions: " + Object.keys(commands).sort().join(", "),
    ],
    sh: () => [],
    ash: () => [],
    oksh: () => [],
    ksh: () => [],
    bash: () => {
      status = 127;
      return [shellPath + ": bash: not found"];
    },
  };
  function move(args, isMove) {
    const name = isMove ? "mv" : "cp",
      [f, rest] = opts(args);
    if (rest.length < 2) return [name + ": missing operand"];
    const dst = rest.pop(),
      dr = resolve(dst),
      outl = [];
    for (const src of rest) {
      const sp = parse(src),
        sname = sp[sp.length - 1],
        sdir = get(sp.slice(0, -1)),
        sn = sdir && sdir.d && sdir.d[sname];
      if (!sn) {
        outl.push(name + ": can't stat '" + esc(src) + "': No such file or directory");
        continue;
      }
      if (sn.d && !isMove && !f.r && !f.R) {
        outl.push("cp: omitting directory '" + esc(src) + "'");
        continue;
      }
      const tp = dr && dr.n.d ? dr.parts.concat(sname) : parse(dst),
        tname = tp.pop(),
        tdir = get(tp);
      if (!tdir || !tdir.d) {
        outl.push(name + ": can't create '" + esc(dst) + "': No such file or directory");
        continue;
      }
      if (!writable(tp.concat(tname)) || (isMove && !writable(sp))) {
        outl.push(name + ": can't create '" + esc(dst) + "': Permission denied");
        continue;
      }
      tdir.d[tname] = isMove ? sn : JSON.parse(JSON.stringify(sn));
      if (isMove) delete sdir.d[sname];
    }
    return outl;
  }
  // split on operators outside quotes
  const split = (s, ops) => {
    const out = [];
    let cur = "",
      q = null;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) {
        if (c === q) q = null;
        cur += c;
        continue;
      }
      if (c === '"' || c === "'") {
        q = c;
        cur += c;
        continue;
      }
      const op = ops.find(o => s.startsWith(o, i));
      if (op) {
        out.push(cur, op);
        cur = "";
        i += op.length - 1;
        continue;
      }
      cur += c;
    }
    out.push(cur);
    return out;
  };
  // run one pipeline
  const runPipe = raw => {
    let line = raw
      .trim()
      .replace(/\s2>&1/g, "")
      .replace(/\s2>\s*\S+/g, "");
    if (!line) return [];
    status = 0;
    let redir = null;
    const rm = line.match(/\s*(>>?)\s*(\S+)\s*$/);
    if (rm) {
      redir = { append: rm[1] === ">>", file: expand(rm[2]) };
      line = line.slice(0, rm.index);
    }
    let data = null,
      outl = [];
    for (const stage of split(line, ["|"]).filter((x, i) => i % 2 === 0)) {
      let a = argv(expand(stage.trim()));
      if (!a.length) continue;
      if (aliases[a[0]]) a = words(aliases[a[0]]).concat(a.slice(1));
      let fn = commands[a[0]];
      if (!fn && a[0].includes("/")) {
        const r = resolve(a[0]);
        if (r && r.n.f && r.n.f.startsWith("\x7fELF")) fn = commands[base(a[0])] || (() => []);
        else {
          status = r ? 126 : 127;
          outl = [
            shellPath +
              ": " +
              esc(a[0]) +
              (r ? ": cannot execute - " + (r.n.d ? "Is a directory" : "Permission denied") : ": not found"),
          ];
          data = [];
          continue;
        }
      }
      if (!fn) {
        status = 127;
        outl = [shellPath + ": " + esc(a[0]) + ": not found"];
        data = [];
        continue;
      }
      outl = fn(a.slice(1), data) || [];
      data = outl.map(plain);
    }
    if (redir) {
      if (redir.file === "/dev/null") return [];
      const e = writeFile(redir.file, (data || []).join("\n"), redir.append);
      if (e) {
        status = 1;
        return [shellPath + ": " + esc(e.replace("can't create", "cannot create"))];
      }
      return [];
    }
    return outl;
  };
  // run a full line
  const runLine = raw => {
    const parts = split(raw, ["&&", "||", ";"]);
    let outl = [],
      op = null;
    for (let i = 0; i < parts.length; i++) {
      if (i % 2) {
        op = parts[i];
        continue;
      }
      if ((op === "&&" && status !== 0) || (op === "||" && status === 0)) continue;
      if (!parts[i].trim()) {
        if (op) {
          status = 2;
          return outl.concat([shellPath + ": syntax error: `" + esc(op) + "' unexpected"]);
        }
        continue;
      }
      outl = outl.concat(runPipe(parts[i]));
    }
    return outl;
  };
  const out = arr => {
    for (const l of arr) lines.push(...String(l).split("\n"));
    if (lines.length > 400) lines = lines.slice(-400);
  };
  const complete = () => {
    const a = input.split(" "),
      last = a[a.length - 1];
    let opt;
    if (a.length === 1)
      opt = [...new Set(Object.keys(commands).concat(Object.keys(aliases)))]
        .filter(x => x.startsWith(last))
        .sort()
        .map(x => x + " ");
    else {
      const i = last.lastIndexOf("/"),
        dir = i >= 0 ? last.slice(0, i + 1) : "",
        pre = last.slice(i + 1);
      const r = resolve(dir || ".");
      if (!r || !r.n.d) return;
      opt = Object.keys(r.n.d)
        .filter(k => k.startsWith(pre) && (pre.startsWith(".") || !k.startsWith(".")))
        .sort()
        .map(k => dir + k + (r.n.d[k].d ? "/" : " "));
    }
    if (opt.length === 1) {
      a[a.length - 1] = opt[0];
      input = a.join(" ");
      return;
    }
    if (opt.length > 1) {
      let c = opt[0];
      for (const o of opt) while (!o.startsWith(c)) c = c.slice(0, -1);
      if (c.length > last.length) {
        a[a.length - 1] = c;
        input = a.join(" ");
        return;
      }
      lines.push(esc(prompt() + input));
      out([opt.map(o => esc(o.trim())).join("  ")]);
    }
  };
  const shellKey = k => {
    if (k === "Enter") {
      lines.push(esc(prompt() + input));
      if (input.trim()) hist.push(input.trim());
      hi = hist.length;
      out(runLine(input));
      input = "";
    } else if (k === "Backspace") input = input.slice(0, -1);
    else if (k === "Tab") complete();
    else if (k === "ArrowUp") {
      if (hi > 0) input = hist[--hi];
    } else if (k === "ArrowDown") {
      hi = Math.min(hi + 1, hist.length);
      input = hist[hi] || "";
    } else if (k === "^C") {
      lines.push(esc(prompt() + input) + "^C");
      input = "";
    } else if (k === "^L") lines = [];
    else if (k === "^U") input = "";
    else if (k === "^W") input = input.replace(/\S+\s*$/, "");
    else if (k === "^D") {
      if (!input) commands.exit();
    } else if (k.length === 1) input += k;
    else return false;
    return true;
  };

  // window manager
  const apps = new Map();
  let focused = null,
    z = 10,
    drag = null,
    curWs = "1",
    spawned = 0;
  const visible = w => !!w && w.isConnected && !w.classList.contains("gone") && !w.classList.contains("off");
  function focus(w) {
    if (!visible(w)) return;
    for (const x of apps.keys()) x.classList.toggle("focus", x === w);
    focused = w;
    render();
  }
  const raise = w => {
    w.style.zIndex = ++z;
  };
  function show(w, keep) {
    w.classList.remove("gone", "off");
    w.dataset.ws = curWs;
    raise(w);
    if (keep && visible(focused)) render();
    else focus(w);
  }
  const stack = () => [...apps.keys()].filter(visible).sort((a, b) => b.style.zIndex - a.style.zIndex);
  const refocus = () => {
    focused = null;
    for (const x of apps.keys()) x.classList.remove("focus");
    const t = stack()[0];
    if (t) focus(t);
    else render();
  };
  function close(w) {
    const a = apps.get(w);
    if (!a) return;
    if (a.fg) fgEnd(a);
    if (a.type === "term" || a.temp) {
      w.remove();
      apps.delete(w);
    } else {
      w.classList.add("gone");
      if (a.onclose) a.onclose();
    }
    if (focused === w || !visible(focused)) refocus();
    else render();
  }
  const cycle = d => {
    const s = [...apps.keys()].filter(visible);
    if (!s.length) return;
    const i = s.indexOf(focused);
    const w = s[(i + d + s.length) % s.length];
    raise(w);
    focus(w);
  };
  const manage = (w, app) => {
    app.win = w;
    app.pre = w.querySelector("pre");
    apps.set(w, app);
    if (!w.dataset.ws) w.dataset.ws = curWs;
    w.addEventListener("pointerenter", () => {
      if (!drag) focus(w);
    });
    w.addEventListener("pointerdown", e => {
      focus(w);
      raise(w);
      kbd.focus({ preventScroll: true });
      if (e.target.closest("a")) return;
      drag = {
        w,
        x: e.clientX,
        y: e.clientY,
        l: w.offsetLeft,
        t: w.offsetTop,
        wd: w.offsetWidth,
        ht: w.offsetHeight,
        rs: e.button === 2,
        moved: false,
      };
      w.setPointerCapture(e.pointerId);
    });
    w.addEventListener("pointermove", e => {
      if (!drag || drag.w !== w) return;
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 3) drag.moved = true;
      const dx = (e.clientX - drag.x) / scale,
        dy = (e.clientY - drag.y) / scale;
      // right drag resizes
      if (drag.rs) {
        w.style.width = Math.round(Math.max(120, drag.wd + dx)) + "px";
        w.style.height = Math.round(Math.max(60, drag.ht + dy)) + "px";
        return;
      }
      w.style.left = Math.round(drag.l + dx) + "px";
      w.style.top = Math.round(clamp(drag.t + dy, -2, 740)) + "px";
    });
    const end = () => {
      if (drag && drag.w === w) {
        w.dataset.moved = drag.moved ? "1" : "";
        drag = null;
      }
    };
    w.addEventListener("pointerup", end);
    w.addEventListener("pointercancel", end);
    w.addEventListener("contextmenu", e => e.preventDefault());
    return app;
  };
  const mkWin = (cls, x, y, wd, ht) => {
    const w = document.createElement("section");
    w.className = "win " + cls;
    w.style.cssText = "left:" + x + "px;top:" + y + "px;width:" + wd + "px;height:" + ht + "px";
    w.innerHTML = "<pre></pre>";
    stage.insertBefore(w, $("#bar"));
    return w;
  };
  document.addEventListener("click", e => {
    const a = e.target.closest("a[data-u]");
    if (a) {
      e.preventDefault();
      go(a.dataset.u);
    }
  });

  // terminals
  let sh = null;
  const fgStart = (t, type, key, html) => {
    fgEnd(t);
    t.fg = { type, key, html };
    t.win.classList.add("fg");
  };
  function fgEnd(t) {
    if (!t.fg) return;
    if (t.fg.type === "vim") {
      vimHost = null;
      vimReset();
      if (vimRestore) {
        vimRestore = false;
        vimLoad("~/about.md", "about.md");
        vimWin.classList.remove("gone");
      }
    }
    t.fg = null;
    t.win.classList.remove("fg");
  }
  const newTerm = (w, fetch) => {
    const t = {
      type: "term",
      lines: fetch ? fetchOut() : [],
      input: "",
      hist: [],
      hi: 0,
      status: 0,
      cwd: homePath.slice(),
      oldpwd: homePath.slice(),
    };
    t.key = k => {
      if (t.fg) return t.fg.key(k);
      bind(t);
      sh = t;
      try {
        return shellKey(k);
      } finally {
        sh = null;
        unbind();
      }
    };
    t.html = () =>
      t.fg
        ? t.fg.html()
        : t.lines.join("\n") +
          (t.lines.length ? "\n" : "") +
          esc(pathStr(t.cwd) + " $ " + t.input) +
          '<span class="cur"> </span>';
    t.after = () => {
      t.pre.scrollTop = t.fg ? 0 : t.pre.scrollHeight;
    };
    return manage(w, t);
  };
  const spawnTerm = fetch => {
    const n = spawned++ % 8,
      w = mkWin("term", 150 + n * 34, 60 + n * 30, 521, 295);
    newTerm(w, fetch);
    show(w);
    return w;
  };

  // vim
  let vimRows = 15,
    vimCols = 57,
    vimHost = null,
    vimRestore = false;
  const vimState = {
    buf: null,
    file: null,
    name: null,
    r: 0,
    c: 0,
    top: 0,
    mode: "n",
    cmd: "",
    msg: "",
    pend: "",
    dirty: false,
    undo: [],
    yank: null,
    nu: false,
    prev: null,
  };
  const vimReset = () =>
    Object.assign(vimState, {
      buf: null,
      file: null,
      name: null,
      r: 0,
      c: 0,
      top: 0,
      mode: "n",
      msg: "",
      dirty: false,
      undo: [],
      prev: null,
    });
  const vimLoad = (p, name) => {
    if (!p) {
      vimReset();
      return;
    }
    name = name || p;
    const r = resolve(p);
    if (r && r.n.d) {
      vimState.msg = '"' + name + '" is a directory';
      return;
    }
    const text = r ? r.n.l || r.n.f : "";
    Object.assign(vimState, {
      buf: text.split("\n"),
      file: "/" + parse(p).join("/"),
      name,
      r: 0,
      c: 0,
      top: 0,
      mode: "n",
      dirty: false,
      undo: [],
      prev: null,
      msg: r
        ? '"' +
          name +
          '" ' +
          text.split("\n").length +
          "L, " +
          new Blob([text]).size +
          "B" +
          (writable(parse(p)) ? "" : " [readonly]")
        : '"' + name + '" [New]',
    });
  };
  const vimShow = () => {
    if (sh && vimHost !== sh) {
      const t = sh;
      if (vimHost) fgEnd(vimHost);
      vimRestore = visible(vimWin);
      vimWin.classList.add("gone");
      vimHost = t;
      fgStart(t, "vim", vimKey, () => {
        vimRows = Math.max(3, Math.floor((t.pre.clientHeight - 24) / 18) - 2);
        scroll();
        return vimHTML();
      });
    } else if (vimHost) {
      raise(vimHost.win);
      focus(vimHost.win);
    } else show(vimWin);
  };
  const vimOpen = (p, name) => {
    vimShow();
    if (vimState.dirty && p) {
      vimState.msg = "E37: No write since last change (add ! to override)";
      return;
    }
    vimLoad(p, name);
  };
  const vimHelp = topic => {
    vimShow();
    const prev =
      vimState.buf && vimState.name !== "help.txt"
        ? {
            buf: vimState.buf,
            file: vimState.file,
            name: vimState.name,
            r: vimState.r,
            c: vimState.c,
            top: vimState.top,
            dirty: vimState.dirty,
            undo: vimState.undo,
            prev: vimState.prev,
          }
        : vimState.prev;
    vimLoad("/usr/share/doc/onl/help.txt", "help.txt");
    vimState.prev = prev;
    if (topic) {
      const i = vimState.buf.findIndex(l => l.trim().startsWith(topic));
      if (i >= 0) {
        vimState.r = i;
        vimState.top = Math.min(i, Math.max(0, vimState.buf.length - vimRows));
      } else vimState.msg = "E149: Sorry, no help for " + topic;
    }
  };
  const snap = () => {
    vimState.undo.push({ buf: vimState.buf.slice(), r: vimState.r, c: vimState.c });
    if (vimState.undo.length > 100) vimState.undo.shift();
    vimState.dirty = true;
  };
  const clampC = ins => {
    vimState.r = clamp(vimState.r, 0, vimState.buf.length - 1);
    const len = vimState.buf[vimState.r].length;
    vimState.c = clamp(vimState.c, 0, ins ? len : Math.max(0, len - 1));
  };
  const scroll = () => {
    if (vimState.r < vimState.top) vimState.top = vimState.r;
    if (vimState.r >= vimState.top + vimRows) vimState.top = vimState.r - vimRows + 1;
  };
  const ensureBuf = () => {
    if (!vimState.buf) {
      vimState.buf = [""];
      vimState.msg = "";
    }
  };
  const word = dir => {
    const s = vimState.buf[vimState.r];
    let c = vimState.c;
    if (dir > 0) {
      c++;
      while (c < s.length && /\w/.test(s[c - 1]) === /\w/.test(s[c]) && s[c] !== " ") c++;
      while (c < s.length && s[c] === " ") c++;
      if (c >= s.length && vimState.r < vimState.buf.length - 1) {
        vimState.r++;
        vimState.c = 0;
        return;
      }
      vimState.c = Math.min(c, Math.max(0, s.length - 1));
    } else {
      c--;
      while (c > 0 && s[c] === " ") c--;
      while (c > 0 && /\w/.test(s[c - 1]) === /\w/.test(s[c]) && s[c - 1] !== " ") c--;
      if (c < 0 && vimState.r > 0) {
        vimState.r--;
        vimState.c = Math.max(0, vimState.buf[vimState.r].length - 1);
        return;
      }
      vimState.c = Math.max(0, c);
    }
  };
  const exCmd = raw => {
    const s = raw.trim(),
      m = s.match(/^(\w+)(!?)\s*(.*)$/) || [],
      c = m[1] || s,
      bang = m[2] === "!",
      arg = m[3] || "";
    const site = { gentoo: "gentoo.lol", git: "git.gentoo.lol", github: "github", search: "search.owain.onl" };
    const save = name => {
      if (!name && !vimState.file) {
        vimState.msg = "E32: No file name";
        return false;
      }
      if (!vimState.buf) vimState.buf = [""];
      const e = writeFile(name || vimState.file, vimState.buf.join("\n"));
      if (e) {
        vimState.msg = "E212: Can't open file for writing";
        return false;
      }
      if (name) {
        vimState.file = "/" + parse(name).join("/");
        vimState.name = name;
      }
      vimState.dirty = false;
      vimState.msg =
        '"' +
        vimState.name +
        '" ' +
        vimState.buf.length +
        "L, " +
        new Blob([vimState.buf.join("\n")]).size +
        "B written";
      return true;
    };
    const quit = () => {
      if (vimState.prev) {
        const p = vimState.prev;
        Object.assign(vimState, p, { msg: "", mode: "n" });
        return;
      }
      if (vimHost) fgEnd(vimHost);
      else close(vimWin);
    };
    if (/^\d+$/.test(s)) {
      if (vimState.buf) {
        vimState.r = +s - 1;
        vimState.c = 0;
        clampC();
        scroll();
      }
      return;
    }
    switch (c) {
      case "q":
      case "quit":
        if (vimState.dirty && !bang) {
          vimState.msg = "E37: No write since last change (add ! to override)";
          return;
        }
        quit();
        return;
      case "w":
      case "write":
        save(arg);
        return;
      case "wq":
      case "x":
      case "xit":
        if (!vimState.dirty && !arg && vimState.file) {
          quit();
          return;
        }
        if (save(arg)) quit();
        return;
      case "e":
      case "edit":
        if (site[arg] || links[arg]) {
          go(links[site[arg] || arg]);
          return;
        }
        if (!arg) {
          vimState.msg = "E32: No file name";
          return;
        }
        if (vimState.dirty && !bang) {
          vimState.msg = "E37: No write since last change (add ! to override)";
          return;
        }
        vimLoad(arg);
        return;
      case "set":
        if (/^(nu|number)$/.test(arg)) vimState.nu = true;
        else if (/^(nonu|nonumber)$/.test(arg)) vimState.nu = false;
        return;
      case "help":
      case "h":
        vimHelp(arg);
        return;
      case "about":
        vimLoad("~/about.md", "about.md");
        return;
      case "noh":
      case "nohlsearch":
        return;
      default:
        vimState.msg = "E492: Not an editor command: " + s;
    }
  };
  const vimKey = k => {
    if (vimState.mode === "c") {
      if (k === "Escape" || (k === "Backspace" && !vimState.cmd)) vimState.mode = "n";
      else if (k === "Backspace") vimState.cmd = vimState.cmd.slice(0, -1);
      else if (k === "Enter") {
        vimState.mode = "n";
        vimState.msg = "";
        exCmd(vimState.cmd);
      } else if (k.length === 1) vimState.cmd += k;
      else return false;
      return true;
    }
    if (vimState.mode === "i") {
      const s = vimState.buf[vimState.r];
      if (k === "Escape") {
        vimState.mode = "n";
        vimState.c = Math.max(0, vimState.c - 1);
        clampC();
      } else if (k === "Enter") {
        vimState.buf.splice(vimState.r, 1, s.slice(0, vimState.c), s.slice(vimState.c));
        vimState.r++;
        vimState.c = 0;
        vimState.dirty = true;
      } else if (k === "Backspace") {
        if (vimState.c > 0) {
          vimState.buf[vimState.r] = s.slice(0, vimState.c - 1) + s.slice(vimState.c);
          vimState.c--;
        } else if (vimState.r > 0) {
          const p = vimState.buf[vimState.r - 1];
          vimState.buf.splice(vimState.r - 1, 2, p + s);
          vimState.r--;
          vimState.c = p.length;
        }
        vimState.dirty = true;
      } else if (k === "Tab") {
        vimState.buf[vimState.r] = s.slice(0, vimState.c) + "    " + s.slice(vimState.c);
        vimState.c += 4;
        vimState.dirty = true;
      } else if (k === "ArrowLeft") vimState.c = Math.max(0, vimState.c - 1);
      else if (k === "ArrowRight") vimState.c = Math.min(s.length, vimState.c + 1);
      else if (k === "ArrowUp") {
        vimState.r = Math.max(0, vimState.r - 1);
        clampC(true);
      } else if (k === "ArrowDown") {
        vimState.r = Math.min(vimState.buf.length - 1, vimState.r + 1);
        clampC(true);
      } else if (k.length === 1) {
        vimState.buf[vimState.r] = s.slice(0, vimState.c) + k + s.slice(vimState.c);
        vimState.c++;
        vimState.dirty = true;
      } else return false;
      scroll();
      return true;
    }
    // normal mode
    if (k === ":") {
      vimState.mode = "c";
      vimState.cmd = "";
      vimState.pend = "";
      return true;
    }
    if (k === "Escape") {
      vimState.pend = "";
      return true;
    }
    if (k === "^F" || k === "^D" || k === "PageDown") {
      if (vimState.buf) {
        vimState.r = Math.min(vimState.buf.length - 1, vimState.r + (k === "^D" ? 7 : vimRows));
        clampC();
        scroll();
      }
      return true;
    }
    if (k === "^B" || k === "^U" || k === "PageUp") {
      if (vimState.buf) {
        vimState.r = Math.max(0, vimState.r - (k === "^U" ? 7 : vimRows));
        clampC();
        scroll();
      }
      return true;
    }
    if (k.length !== 1 && !/^Arrow/.test(k)) return false;
    if (!vimState.buf && !"iaoIAOs".includes(k)) return true;
    ensureBuf();
    const p = vimState.pend + k;
    vimState.pend = "";
    const s = vimState.buf[vimState.r];
    switch (p) {
      case "h":
      case "ArrowLeft":
        vimState.c--;
        break;
      case "l":
      case "ArrowRight":
      case " ":
        vimState.c++;
        break;
      case "j":
      case "ArrowDown":
        vimState.r++;
        break;
      case "k":
      case "ArrowUp":
        vimState.r--;
        break;
      case "0":
        vimState.c = 0;
        break;
      case "^":
        vimState.c = s.search(/\S|$/);
        break;
      case "$":
        vimState.c = s.length;
        break;
      case "w":
        word(1);
        break;
      case "b":
        word(-1);
        break;
      case "gg":
        vimState.r = 0;
        vimState.c = 0;
        break;
      case "G":
        vimState.r = vimState.buf.length - 1;
        vimState.c = 0;
        break;
      case "g":
      case "d":
      case "y":
      case "Z":
        vimState.pend = p;
        return true;
      case "i":
        vimState.mode = "i";
        snap();
        return true;
      case "a":
        vimState.mode = "i";
        snap();
        vimState.c = Math.min(s.length, vimState.c + 1);
        return true;
      case "I":
        vimState.mode = "i";
        snap();
        vimState.c = s.search(/\S|$/);
        return true;
      case "A":
        vimState.mode = "i";
        snap();
        vimState.c = s.length;
        return true;
      case "o":
        snap();
        vimState.buf.splice(vimState.r + 1, 0, "");
        vimState.r++;
        vimState.c = 0;
        vimState.mode = "i";
        scroll();
        return true;
      case "O":
        snap();
        vimState.buf.splice(vimState.r, 0, "");
        vimState.c = 0;
        vimState.mode = "i";
        scroll();
        return true;
      case "s":
        snap();
        vimState.buf[vimState.r] = s.slice(0, vimState.c) + s.slice(vimState.c + 1);
        vimState.mode = "i";
        return true;
      case "x":
        if (s.length) {
          snap();
          vimState.buf[vimState.r] = s.slice(0, vimState.c) + s.slice(vimState.c + 1);
        }
        break;
      case "D":
        snap();
        vimState.buf[vimState.r] = s.slice(0, vimState.c);
        break;
      case "dd":
        snap();
        vimState.yank = [s];
        vimState.buf.splice(vimState.r, 1);
        if (!vimState.buf.length) vimState.buf = [""];
        break;
      case "dw":
        snap();
        {
          const e = s.slice(vimState.c).search(/\s\S|$/);
          vimState.buf[vimState.r] = s.slice(0, vimState.c) + s.slice(vimState.c + (e < 0 ? s.length : e + 1));
        }
        break;
      case "yy":
        vimState.yank = [s];
        vimState.msg = "";
        break;
      case "p":
        if (vimState.yank) {
          snap();
          vimState.buf.splice(vimState.r + 1, 0, ...vimState.yank);
          vimState.r++;
        }
        break;
      case "P":
        if (vimState.yank) {
          snap();
          vimState.buf.splice(vimState.r, 0, ...vimState.yank);
        }
        break;
      case "J":
        if (vimState.r < vimState.buf.length - 1) {
          snap();
          vimState.c = s.length;
          vimState.buf.splice(vimState.r, 2, s + " " + vimState.buf[vimState.r + 1].trim());
        }
        break;
      case "u":
        if (vimState.undo.length) {
          const u = vimState.undo.pop();
          vimState.buf = u.buf;
          vimState.r = u.r;
          vimState.c = u.c;
          vimState.dirty = !!vimState.undo.length;
          vimState.msg = "1 change; before #" + (vimState.undo.length + 1);
        } else vimState.msg = "Already at oldest change";
        break;
      case "ZZ":
        exCmd("x");
        return true;
      default:
        return true;
    }
    clampC();
    scroll();
    return true;
  };
  const vimSplash = () => {
    const mid = s => " ".repeat(Math.max(0, Math.floor((vimCols - s.length) / 2)));
    const t = '<span class="t">~</span>',
      row = (e, what) =>
        t + "    type  :" + e + '<span class="e">&lt;Enter&gt;</span>' + " ".repeat(Math.max(1, 15 - e.length)) + what;
    return [
      '<span class="cur"> </span>',
      t,
      t + mid("owain@onl") + "owain@onl",
      t,
      t + mid("version 9.2.1352") + "version 9.2.1352",
      t + mid("by owain") + "by owain",
      t +
        mid("owain.onl is open source and freely distributable") +
        "owain.onl is open source and freely distributable",
      t,
      row("about", "about me"),
      row("help", "keys and commands"),
      row("q", "to exit"),
      t,
      t +
        "    sites: " +
        link(links["gentoo.lol"], "gentoo.lol") +
        "  " +
        link(links["git.gentoo.lol"], "git.gentoo.lol") +
        "  " +
        link(links.github, "github"),
      t,
      t,
    ];
  };
  const vimHTML = () => {
    const r = [];
    if (!vimState.buf) r.push(...vimSplash());
    else {
      const gut = vimState.nu ? 4 : 0;
      for (let i = 0; i < vimRows; i++) {
        const n = vimState.top + i,
          s = vimState.buf[n];
        if (s === undefined) {
          r.push('<span class="t">~</span>');
          continue;
        }
        const g = vimState.nu ? '<span class="k">' + pad(n + 1, 3) + " </span>" : "";
        r.push(g + linkify(s.slice(0, vimCols - gut), n === vimState.r && vimState.mode !== "c" ? vimState.c : -1));
      }
    }
    let st;
    if (vimState.mode === "c") st = ":" + esc(vimState.cmd) + '<span class="cur"> </span>';
    else {
      const left = vimState.mode === "i" ? "<b>-- INSERT --</b>" : esc(vimState.msg.slice(0, 38)),
        llen = vimState.mode === "i" ? 12 : Math.min(vimState.msg.length, 38);
      const pos = vimState.buf
        ? vimState.r + 1 + "," + (vimState.buf[vimState.r].length ? vimState.c + 1 : "0-1")
        : "0,0-1";
      const where =
        !vimState.buf || vimState.buf.length <= vimRows
          ? "All"
          : vimState.top === 0
            ? "Top"
            : vimState.top + vimRows >= vimState.buf.length
              ? "Bot"
              : Math.round((vimState.top / (vimState.buf.length - vimRows)) * 100) + "%";
      st = left + " ".repeat(Math.max(1, 39 - llen)) + rpad(pos, 14) + where;
    }
    r.push(st);
    return r.join("\n");
  };

  // top
  const procs = [
    [16423, 16420, "owain", "S", "1803m", "11%", "dwl -s /home/owain/.config/dwl/startup", 4],
    [16561, 1, "owain", "S", "530m", "3%", "foot --app-id=desktop", 2],
    [16471, 1, "owain", "S", "262m", "2%", "{wireplumber} /usr/bin/wireplumber", 1],
    [16590, 1, "owain", "S", "530m", "3%", "foot --app-id=desktop", 2],
    [16431, 16428, "owain", "S", "82728", "0%", "waybar", 2],
    [16463, 1, "owain", "S", "10920", "0%", "/usr/bin/pipewire", 2],
    [16575, 16563, "owain", "R", "1692", "0%", "top", 1],
    [2654, 1, "messageb", "S", "1640", "0%", "{dbus-daemon} /usr/bin/dbus-daemon", 1],
    [7386, 2, "root", "IW", "0", "0%", "[kworker/u16:11-events]", 1],
    [11470, 2, "root", "IW<", "0", "0%", "[kworker/u17:0-iwlwifi]", 1],
    [2722, 2721, "root", "S", "1337m", "8%", "{tailscaled} /usr/sbin/tailscaled", 2],
    [16435, 1, "owain", "S", "530m", "3%", "foot --app-id=desktop", 1],
    [3101, 1, "owain", "S", "48212", "0%", "node gentoo.lol", 3, links["gentoo.lol"]],
    [3103, 1, "owain", "S", "742m", "4%", "forgejo git.gentoo.lol", 3, links["git.gentoo.lol"]],
    [3120, 1, "owain", "S", "211m", "1%", "searxng search.owain.onl", 2, links["search.owain.onl"]],
    [17002, 1, "owain", "S", "96m", "0%", "workerd owain.onl", 3, "https://owain.onl"],
  ].map(p => ({
    pid: p[0],
    ppid: p[1],
    user: p[2],
    stat: p[3],
    vsz: p[4],
    pv: p[5],
    cmd: p[6],
    w: p[7],
    u: p[8],
    cpu: 0,
    core: 0,
  }));
  let cpuLine = [0, 0, 0, 98, 0, 0, 0],
    typing = 0;
  const tickTop = () => {
    procs.forEach(p => {
      const w = p.w + (typing && /foot|dwl/.test(p.cmd) ? 3 : 0);
      p.cpu = Math.random() < w * 0.12 ? 1 + Math.floor(Math.random() * w * 2) : 0;
      p.core = Math.floor(Math.random() * 4);
    });
    typing = 0;
    const busy = Math.min(
      procs.reduce((s, p) => s + p.cpu, 0),
      60,
    );
    const usr = Math.round(busy * 0.6),
      sys = Math.round(busy * 0.3);
    cpuLine = [usr, sys, 0, 100 - usr - sys - (busy ? 1 : 0), busy ? 1 : 0, 0, 0];
    mem = Math.max(700000, Math.min(760000, mem + Math.round((Math.random() - 0.5) * 4000)));
    load = load.map((l, i) => Math.max(0, l + (busy / 100 - l) / [3, 12, 30][i] + (Math.random() - 0.5) * 0.02));
  };
  const topHTML = () => {
    const rows = procs
      .slice()
      .sort((a, b) => b.cpu - a.cpu || procs.indexOf(a) - procs.indexOf(b))
      .slice(0, 12);
    const l = [
      "Mem: " + mem + "K used, " + (16262136 - mem) + "K free, 18892K shrd, 26376K buff, 381234K cached",
      "CPU: " +
        ["usr", "sys", "nic", "idle", "io", "irq", "sirq"].map((n, i) => pad(cpuLine[i], 3) + "% " + n).join(" "),
      "Load average: " +
        load.map(x => x.toFixed(2)).join(" ") +
        " 1/202 " +
        (3629 + Math.floor((Date.now() - t0) / 3000)),
      '<span class="hd">  PID  PPID USER     STAT   VSZ %VSZ CPU %CPU COMMAND</span>',
    ];
    rows.forEach((p, i) => {
      const head =
        pad(p.pid, 5) +
        " " +
        pad(p.ppid, 5) +
        " " +
        rpad(p.user, 8) +
        " " +
        rpad(p.stat, 4) +
        " " +
        pad(p.vsz, 5) +
        " " +
        pad(p.pv, 4) +
        " " +
        pad(p.core, 3) +
        " " +
        pad(p.cpu, 3) +
        "% ";
      const cmd = p.cmd.slice(0, 18),
        h = i === 11 ? '<span class="cur">' + head[0] + "</span>" + head.slice(1) : head;
      l.push(h + (p.u ? link(p.u, cmd) : esc(cmd)));
    });
    return l.join("\n");
  };

  // open a new top window
  let tops = 0;
  const spawnTop = () => {
    const n = tops++ % 6,
      w = mkWin("topw", 300 + n * 34, 120 + n * 30, 629, 384);
    manage(w, {
      type: "top",
      temp: true,
      key: k => {
        if (k === "q") {
          close(w);
          return true;
        }
        return false;
      },
      html: topHTML,
    });
    show(w, true);
    return w;
  };

  // yazi
  const yaziState = { cwd: homePath.slice(), sel: {}, hidden: false };
  let yHost = null;
  const yaziWidths = [12, 33, 28],
    yaziRows = 16;
  const yEntries = parts => {
    const n = get(parts);
    if (!n || !n.d) return [];
    return Object.keys(n.d)
      .filter(k => yaziState.hidden || !k.startsWith("."))
      .sort((a, b) => !!n.d[b].d - !!n.d[a].d || a.localeCompare(b))
      .map(k => [k, n.d[k]]);
  };
  const yk = p => "/" + p.join("/");
  const yIdx = p => clamp(yaziState.sel[yk(p)] || 0, 0, Math.max(0, yEntries(p).length - 1));
  const yCur = () => yEntries(yaziState.cwd)[yIdx(yaziState.cwd)];
  const yMove = d => {
    const n = yEntries(yaziState.cwd).length;
    if (n) yaziState.sel[yk(yaziState.cwd)] = clamp(yIdx(yaziState.cwd) + d, 0, n - 1);
  };
  const yUp = () => {
    if (!yaziState.cwd.length) return;
    const k = yaziState.cwd[yaziState.cwd.length - 1];
    yaziState.cwd = yaziState.cwd.slice(0, -1);
    yaziState.sel[yk(yaziState.cwd)] = Math.max(
      0,
      yEntries(yaziState.cwd).findIndex(e => e[0] === k),
    );
  };
  const yOpen = () => {
    const e = yCur();
    if (!e) return;
    const [k, n] = e,
      p = yaziState.cwd.concat(k);
    if (n.d) yaziState.cwd = p;
    else if (n.l) go(n.l);
    else if (n.f.startsWith("\x7fELF")) return;
    else if (yHost) {
      sh = yHost;
      try {
        vimOpen(yk(p), pathStr(p));
      } finally {
        sh = null;
      }
    } else vimOpen(yk(p), pathStr(p));
  };
  const yCell = (k, n, w, cls, data) => {
    const t = " " + rpad(k.length > w - 2 ? k.slice(0, w - 3) + "…" : k, w - 1);
    const c = [cls, n && n.d ? "dir" : n && n.l ? "ln" : ""].filter(Boolean).join(" ");
    return (
      "<span" + (data ? ' data-y="' + data + '"' : "") + (c ? ' class="' + c + '"' : "") + ">" + esc(t) + "</span>"
    );
  };
  const yColumn = (parts, w, col, active) => {
    const ent = yEntries(parts),
      sel = yIdx(parts),
      off = Math.max(0, sel - yaziRows + 1);
    return Array.from({ length: yaziRows }, (_, i) => {
      const e = ent[off + i];
      return e ? yCell(e[0], e[1], w, off + i === sel ? active : "", col + ":" + (off + i)) : " ".repeat(w);
    });
  };
  const yaziHTML = () => {
    const parent = yaziState.cwd.length
      ? yColumn(yaziState.cwd.slice(0, -1), yaziWidths[0], "p", "yp")
      : Array(yaziRows).fill(" ".repeat(yaziWidths[0]));
    const cur = yColumn(yaziState.cwd, yaziWidths[1], "c", "hd"),
      e = yCur();
    let prev = Array(yaziRows).fill(" ".repeat(yaziWidths[2]));
    if (e && e[1].d) prev = yColumn(yaziState.cwd.concat(e[0]), yaziWidths[2], "v", "");
    else if (e) {
      const txt = e[1].l ? ["-> " + e[1].l] : e[1].f.startsWith("\x7fELF") ? ["binary file"] : e[1].f.split("\n");
      prev = prev.map((b, i) =>
        txt[i] !== undefined ? " " + esc(rpad(txt[i].slice(0, yaziWidths[2] - 1), yaziWidths[2] - 1)) : b,
      );
    }
    const rows = [" " + '<b class="c">' + esc(pathStr(yaziState.cwd)) + "</b>"];
    for (let i = 0; i < yaziRows; i++) rows.push(parent[i] + " " + cur[i] + " " + prev[i]);
    const n = yEntries(yaziState.cwd).length,
      info = e ? "  " + perms(e[1]) + "  " + (e[1].d ? Object.keys(e[1].d).length + " items" : human(size(e[1]))) : "";
    const right = n ? yIdx(yaziState.cwd) + 1 + "/" + n + " " : "0/0 ";
    rows.push(
      '<span class="ym"> NOR </span>' +
        esc(info) +
        " ".repeat(Math.max(1, 75 - 5 - info.length - right.length)) +
        right,
    );
    return rows.join("\n");
  };
  const yaziKey = k => {
    if (k === "j" || k === "ArrowDown") yMove(1);
    else if (k === "k" || k === "ArrowUp") yMove(-1);
    else if (k === "h" || k === "ArrowLeft" || k === "Backspace") yUp();
    else if (k === "l" || k === "ArrowRight" || k === "Enter" || k === "o") yOpen();
    else if (k === "g") yaziState.sel[yk(yaziState.cwd)] = 0;
    else if (k === "G") yMove(1e6);
    else if (k === "^D" || k === "PageDown") yMove(8);
    else if (k === "^U" || k === "PageUp") yMove(-8);
    else if (k === ".") yaziState.hidden = !yaziState.hidden;
    else if (k === "~") yaziState.cwd = homePath.slice();
    else if (k === "q") close(yWin);
    else return false;
    return true;
  };
  let yWin = null;
  function openYazi(parts) {
    if (!yWin) {
      yWin = mkWin("yazi", 330, 110, 640, 360);
      manage(yWin, { type: "yazi", key: yaziKey, html: yaziHTML });
      wheel(yWin, yMove);
    }
    if (parts) yaziState.cwd = parts;
    show(yWin);
  }
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-y]");
    if (!el) return;
    const host = [...apps.values()].find(a => a.fg && a.win.contains(el));
    if (!host && (!yWin || yWin.dataset.moved)) return;
    yHost = host || null;
    const [col, i] = el.dataset.y.split(":"),
      idx = +i;
    if (col === "c") {
      if (yIdx(yaziState.cwd) === idx) yOpen();
      else yaziState.sel[yk(yaziState.cwd)] = idx;
    } else if (col === "p") {
      const k = yEntries(yaziState.cwd.slice(0, -1))[idx];
      yaziState.cwd = yaziState.cwd.slice(0, -1);
      yaziState.sel[yk(yaziState.cwd)] = idx;
      if (k && !k[1].d) yaziState.sel[yk(yaziState.cwd)] = idx;
    } else if (col === "v") {
      const c = yCur();
      if (c && c[1].d) {
        yaziState.cwd = yaziState.cwd.concat(c[0]);
        yaziState.sel[yk(yaziState.cwd)] = idx;
      }
    }
    yHost = null;
    render();
  });

  // rofi
  const rofiState = { open: false, q: "", i: 0 };
  const rofiEl = $("#rofi"),
    rpre = rofiEl.querySelector("pre");
  const rofiEntries = [
    ["foot", "terminal", () => spawnTerm()],
    ["yazi", "files", () => openYazi()],
    ["vim", "about.md", () => vimOpen("~/about.md", "about.md")],
    ["help", "keys and commands", () => vimHelp()],
    ["top", "processes", () => spawnTop()],
    ["fastfetch", "system info", () => spawnTerm(true)],
    ["gentoo.lol", "my site", () => go(links["gentoo.lol"])],
    ["git.gentoo.lol", "source code", () => go(links["git.gentoo.lol"])],
    ["search.owain.onl", "web search", () => go(links["search.owain.onl"])],
    ["github", "github.com/owainxyz", () => go(links.github)],
  ];
  const rMatches = () => rofiEntries.filter(e => (e[0] + " " + e[1]).toLowerCase().includes(rofiState.q.toLowerCase()));
  function rofi(on) {
    rofiState.open = on === undefined ? !rofiState.open : on;
    rofiState.q = "";
    rofiState.i = 0;
    rofiEl.hidden = !rofiState.open;
    if (rofiState.open) {
      kbd.focus({ preventScroll: true });
      rofiRender();
    }
  }
  const rRun = e => {
    rofi(false);
    e[2]();
    render();
  };
  const rofiKey = k => {
    const m = rMatches(),
      n = Math.max(1, m.length);
    if (k === "Escape" || k === "^C") rofi(false);
    else if (k === "Enter") {
      if (m[rofiState.i]) rRun(m[rofiState.i]);
    } else if (k === "ArrowDown" || k === "Tab") rofiState.i = (rofiState.i + 1) % n;
    else if (k === "ArrowUp") rofiState.i = (rofiState.i - 1 + n) % n;
    else if (k === "Backspace") {
      rofiState.q = rofiState.q.slice(0, -1);
      rofiState.i = 0;
    } else if (k === "^U") {
      rofiState.q = "";
      rofiState.i = 0;
    } else if (k.length === 1) {
      rofiState.q += k;
      rofiState.i = 0;
    } else return false;
    return true;
  };
  const rofiRender = () => {
    const m = rMatches(),
      rows = ['<b class="c">drun</b>: ' + esc(rofiState.q) + '<span class="cur"> </span>', ""];
    m.forEach((e, i) =>
      rows.push(
        '<span data-r="' +
          i +
          '"' +
          (i === rofiState.i ? ' class="sel"' : "") +
          ">" +
          esc(" " + rpad(e[0], 19)) +
          '<span class="dim">' +
          esc(rpad(e[1], 37)) +
          "</span></span>",
      ),
    );
    if (!m.length) rows.push('<span class="dim"> no matches</span>');
    while (rows.length < 13) rows.push("");
    rpre.innerHTML = rows.join("\n");
  };
  rofiEl.addEventListener("pointermove", e => {
    const r = e.target.closest("[data-r]");
    if (r && +r.dataset.r !== rofiState.i) {
      rofiState.i = +r.dataset.r;
      rofiRender();
    }
  });
  rofiEl.addEventListener("click", e => {
    const r = e.target.closest("[data-r]");
    if (r) {
      const m = rMatches()[+r.dataset.r];
      if (m) rRun(m);
    }
  });
  rofiEl.addEventListener("pointerdown", () => kbd.focus({ preventScroll: true }));
  stage.addEventListener("pointerdown", e => {
    if (rofiState.open && !e.target.closest("#rofi")) {
      rofi(false);
    }
  });
  stage.addEventListener("dblclick", e => {
    if (e.target === stage) rofi(true);
  });
  stage.addEventListener("contextmenu", e => {
    if (e.target === stage) {
      e.preventDefault();
      rofi(true);
    }
  });

  // bar
  const tags = [...document.querySelectorAll("#tags b")];
  const ws = n => {
    curWs = String(n);
    tags.forEach(t => t.classList.toggle("on", t.textContent === curWs));
    for (const w of apps.keys()) w.classList.toggle("off", w.dataset.ws !== curWs);
    if (!visible(focused)) refocus();
    else render();
  };
  const sendTo = n => {
    if (!visible(focused)) return;
    focused.dataset.ws = String(n);
    ws(curWs);
  };
  tags.forEach(t => t.addEventListener("click", () => ws(t.textContent)));
  let bat = "";
  if (navigator.getBattery)
    navigator.getBattery().then(b => {
      const u = () => {
        batLevel = Math.round(b.level * 100);
        batCharging = b.charging;
        bat = " | BAT " + batLevel + "%";
        drawBar();
      };
      u();
      b.addEventListener("levelchange", u);
      b.addEventListener("chargingchange", u);
    });
  const drawBar = () => {
    const n = new Date(),
      p2 = x => String(x).padStart(2, "0");
    $("#st").textContent =
      "| " +
      p2(n.getMonth() + 1) +
      "/" +
      p2(n.getDate()) +
      "/" +
      n.getFullYear() +
      " | " +
      p2(n.getHours()) +
      ":" +
      p2(n.getMinutes()) +
      ":" +
      p2(n.getSeconds()) +
      " | RAM " +
      Math.round(mem / 162621) +
      "% | VOL 40% | BRI 100%" +
      bat;
  };

  // draw
  function render() {
    for (const [w, a] of apps)
      if (visible(w)) {
        a.pre.innerHTML = a.html();
        if (a.after) a.after();
      }
    if (rofiState.open) rofiRender();
  }

  // keys go to focused window
  // blinking cursor
  let blinkT = null;
  const blink = () => {
    clearInterval(blinkT);
    stage.classList.remove("blink");
    blinkT = setInterval(() => stage.classList.toggle("blink"), 500);
  };
  const key = k => {
    typing++;
    blink();
    if (rofiState.open) return rofiKey(k);
    if (!visible(focused)) return false;
    return apps.get(focused).key(k);
  };
  document.addEventListener("keydown", e => {
    if (e.altKey && !e.ctrlKey && !e.metaKey) {
      const d = /^Digit([1-9])$/.exec(e.code),
        c = e.code;
      let done = true;
      if (d) e.shiftKey ? sendTo(d[1]) : ws(d[1]);
      else if (c === "Enter" || c === "NumpadEnter") spawnTerm();
      else if (c === "KeyP" || c === "KeyD") rofi();
      else if (c === "KeyC" && e.shiftKey) {
        if (visible(focused)) close(focused);
      } else if (c === "KeyJ") cycle(1);
      else if (c === "KeyK") cycle(-1);
      else done = false;
      if (done) {
        e.preventDefault();
        render();
      }
      return;
    }
    if (e.metaKey || e.altKey) return;
    let k = e.key;
    if (e.ctrlKey) {
      if ("clwudfb".includes(k)) k = "^" + k.toUpperCase();
      else return;
    }
    if (k === "Unidentified" || k === "Process") return;
    if (key(k)) {
      e.preventDefault();
      render();
    }
  });
  kbd.value = " ";
  kbd.addEventListener("input", e => {
    if (e.inputType === "deleteContentBackward") key("Backspace");
    else for (const ch of kbd.value.replace(/^ /, "")) key(ch === "\n" ? "Enter" : ch);
    kbd.value = " ";
    render();
  });
  // scroll wheel
  const wheel = (w, fn) =>
    w.addEventListener(
      "wheel",
      e => {
        e.preventDefault();
        fn(Math.sign(e.deltaY));
        render();
      },
      { passive: false },
    );

  // start
  const fetchWin = $("#fetch"),
    vimWin = $("#vim"),
    topWin = $("#top");
  newTerm(fetchWin, true);
  manage(vimWin, {
    type: "vim",
    key: vimKey,
    html: () => {
      vimRows = 15;
      return vimHTML();
    },
    onclose: vimReset,
  });
  manage(topWin, {
    type: "top",
    key: k => {
      if (k === "q") {
        close(topWin);
        return true;
      }
      return false;
    },
    html: topHTML,
  });
  wheel(vimWin, d => {
    if (!vimState.buf) return;
    vimState.top = clamp(vimState.top + d * 3, 0, Math.max(0, vimState.buf.length - vimRows));
    vimState.r = clamp(vimState.r, vimState.top, vimState.top + vimRows - 1);
    clampC();
  });
  vimWin.addEventListener("click", e => {
    if (vimWin.dataset.moved || !vimState.buf || vimState.mode === "c" || e.target.closest("a")) return;
    const b = vimWin.querySelector("pre").getBoundingClientRect(),
      row = Math.floor(((e.clientY - b.top) / scale - 12) / 18),
      col = Math.floor(((e.clientX - b.left) / scale - 18) / 8) - (vimState.nu ? 4 : 0);
    if (row < 0 || row >= vimRows || vimState.top + row >= vimState.buf.length) return;
    vimState.r = vimState.top + row;
    vimState.c = Math.max(0, col);
    clampC(vimState.mode === "i");
    render();
  });
  vimLoad("about.md");
  focus(fetchWin);
  tickTop();
  drawBar();
  render();
  blink();
  setInterval(drawBar, 1000);
  setInterval(() => {
    tickTop();
    render();
  }, 3000);
  // boot screen
  (() => {
    // vga 8x16 font
    const el = document.createElement("canvas");
    el.id = "boot";
    document.body.appendChild(el);
    const g = el.getContext("2d"),
      FONT = Uint8Array.from(
        atob(
          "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AAB4zMzM2MzGxsbMAAAAAAAA/sbGwMDAwMDAwAAAAAAAAAAAAP5sbGxsbGwAAAAAAAD+xmAwGBgwYMb+AAAAAAAAAAAAftjY2NjYcAAAAAAAAAAAAGZmZmZmZnxgYMAAAAAAAHbcGBgYGBgYAAAAAAAAfhg8ZmZmZjwYfgAAAAAAADhsxsb+xsbGbDgAAAAAAAA4bMbGxmxsbGzuAAAAAAAAHjAYDD5mZmZmPAAAAAAAAAAAAH7b29t+AAAAAAAAAAAAAwZ+29vzfmDAAAAAAAAAHDBgYHxgYGAwHAAAAAAAAAB8xsbGxsbGxsYAAAAAAAAAAP4AAP4AAP4AAAAAAAAAAAAYGH4YGAAAfgAAAAAAAAAwGAwGDBgwAH4AAAAAAAAADBgwYDAYDAB+AAAAAAAADhsbGBgYGBgYGBgYGBgYGBgYGBgYGBjY2NhwAAAAAAAAAAAYAH4AGAAAAAAAAAAAAAAAdtwAdtwAAAAAAAAAOGxsOAAAAAAAAAAAAAAAAAAAAAAAABgYAAAAAAAAAAAAAAAAAAAYAAAAAAAAAAAADwwMDAwM7GxsPBwAAAAAAGw2NjY2NgAAAAAAAAAAAAA8ZgwYMn4AAAAAAAAAAAAAAAAAfn5+fn5+fgAAAAAAAAAAAAAAAAAAAAAAAAAAAA==",
        ),
        ch => ch.charCodeAt(0),
      );
    const atlas = document.createElement("canvas");
    atlas.width = 2048;
    atlas.height = 16;
    {
      const a = atlas.getContext("2d"),
        im = a.createImageData(2048, 16);
      for (let ch = 0; ch < 256; ch++)
        for (let y = 0; y < 16; y++)
          for (let x = 0; x < 8; x++)
            if (FONT[ch * 16 + y] & (0x80 >> x)) {
              const o = (y * 2048 + ch * 8 + x) * 4;
              im.data[o] = im.data[o + 1] = im.data[o + 2] = 0xaa;
              im.data[o + 3] = 255;
            }
      a.putImageData(im, 0, 0);
    }
    let curOn = true,
      cur = [0, 0];
    let termCols = 170,
      termRows = 48;
    const okp = t => rpad(t, termCols - 7) + "[ ok ]";
    const s = t => "* " + t;
    // text, delay, ok delay
    const steps = [
      ["", 0],
      ["OpenRC 0.63 is starting up Linux 6.18.66-0-lts (x86_64)", 60],
      ["", 0],
      [s("/proc is already mounted"), 90],
      [s("Mounting /run ..."), 30, 30],
      [s("/run/openrc: creating directory"), 20],
      [s("/run/lock: creating directory"), 15],
      [s("/run/lock: correcting owner"), 15],
      [s("Caching service dependencies ..."), 30, 170],
      [s("Remounting devtmpfs on /dev ..."), 20, 20],
      [s("Mounting /dev/mqueue ..."), 15, 15],
      [s("Mounting security filesystem ..."), 15, 15],
      [s("Mounting debug filesystem ..."), 15, 15],
      [s("Mounting persistent storage (pstore) filesystem ..."), 15, 20],
      [s("Starting udev ..."), 30, 90],
      [s("Generating a rule to create a /dev/root symlink ..."), 20, 20],
      [s("Populating /dev with existing devices through uevents ..."), 20, 110],
      [s("Waiting for uevents to be processed ..."), 20, 420],
      [s("Loading hardware drivers ..."), 30, 140],
      [s("Loading modules ..."), 20, 60],
      [s("Setting system clock using the hardware clock [UTC] ..."), 20, 40],
      [s("Checking local filesystems  ..."), 20, 190],
      [s("Remounting filesystems ..."), 20, 40],
      [s("Mounting local filesystems ..."), 20, 30],
      [s("Configuring kernel parameters ..."), 20, 30],
      [s("Creating user login records ..."), 15, 15],
      [s("Cleaning /tmp directory ..."), 15, 15],
      [s("Setting hostname ..."), 15, 15],
      [s("Starting busybox syslog ..."), 20, 40],
      [s("Starting iwd ..."), 30, 120],
      [s("Starting networking ... * lo ..."), 30, 80],
      [s("Starting dbus ..."), 25, 90],
      [s("Starting seatd ..."), 25, 60],
      [s("Starting tailscaled ..."), 25, 180],
      [s("Starting busybox crond ..."), 25, 40],
      [s("Starting local ..."), 20, 40],
      ["", 0],
      ["Welcome to Alpine Linux 3.24", 150],
      ["Kernel 6.18.66-0-lts on x86_64 (/dev/tty1)", 0],
      ["", 0],
      ["onl login: owain (automatic login)", 380],
    ];
    // stretch to 4.3s
    const total = steps.reduce((a, x) => a + x[1] + (x[2] || 0), 0),
      k = 4300 / total;
    const shown = [],
      timers = [];
    const draw = () => {
      g.fillStyle = "#000";
      g.fillRect(0, 0, el.width, el.height);
      const rows = shown.slice(-termRows).map(r => r || "");
      rows.forEach((r, y) => {
        for (let x = 0; x < Math.min(r.length, termCols); x++) {
          const ch = r.charCodeAt(x);
          if (ch !== 32 && ch < 256) g.drawImage(atlas, ch * 8, 0, 8, 16, x * 8, y * 16, 8, 16);
        }
      });
      const last = rows.length ? rows.length - 1 : 0;
      cur = [Math.min((rows[last] || "").length, termCols - 1), last];
      if (curOn) {
        g.fillStyle = "#aaa";
        g.fillRect(cur[0] * 8, cur[1] * 16 + 14, 8, 2);
      }
    };
    let t = 0;
    steps.forEach(([txt, before, ok]) => {
      t += before * k;
      const i = shown.length;
      shown.push(null);
      timers.push(
        setTimeout(() => {
          shown[i] = txt;
          shown.length = i + 1;
          if (/automatic login/.test(txt)) curOn = false;
          draw();
        }, t),
      );
      if (ok) {
        t += ok * k;
        timers.push(
          setTimeout(() => {
            shown[i] = okp(txt);
            draw();
          }, t),
        );
      }
    });
    shown.length = 0;
    const done = e => {
      if (e && e.type === "keydown") {
        if (
          e.metaKey ||
          e.altKey ||
          e.ctrlKey ||
          /^(Meta|OS|Super|Hyper|Alt|AltGraph|Control|Shift|CapsLock|NumLock|ScrollLock|Fn|Unidentified)$/.test(e.key)
        )
          return;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      document.documentElement.classList.remove("booting", "nowin");
      timers.forEach(x => {
        clearTimeout(x);
        clearInterval(x);
      });
      el.remove();
      removeEventListener("keydown", done, true);
      removeEventListener("pointerdown", done, true);
      removeEventListener("resize", size);
    };
    // hold, black, teal, then desktop
    timers.push(
      setTimeout(() => {
        shown.length = 0;
        draw();
      }, 6300),
    );
    timers.push(
      setTimeout(() => {
        el.remove();
        document.documentElement.classList.remove("booting");
        document.documentElement.classList.add("nowin");
      }, 7300),
    );
    timers.push(setTimeout(done, 8900));
    // fill the window
    const size = () => {
      el.width = Math.ceil(innerWidth / scale);
      el.height = Math.ceil(innerHeight / scale);
      termCols = el.width >> 3;
      termRows = el.height >> 4;
      draw();
    };
    addEventListener("keydown", done, true);
    addEventListener("pointerdown", done, true);
    addEventListener("resize", size);
    size();
  })();
  kbd.focus({ preventScroll: true });
})();
