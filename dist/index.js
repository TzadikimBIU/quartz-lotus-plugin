import { createRequire } from 'module';
import crypto from 'crypto';
import vm from 'vm';

createRequire(import.meta.url);

// node_modules/unist-util-is/lib/index.js
var convert = (
  // Note: overloads in JSDoc can’t yet use different `@template`s.
  /**
   * @type {(
   *   (<Condition extends string>(test: Condition) => (node: unknown, index?: number | null | undefined, parent?: Parent | null | undefined, context?: unknown) => node is Node & {type: Condition}) &
   *   (<Condition extends Props>(test: Condition) => (node: unknown, index?: number | null | undefined, parent?: Parent | null | undefined, context?: unknown) => node is Node & Condition) &
   *   (<Condition extends TestFunction>(test: Condition) => (node: unknown, index?: number | null | undefined, parent?: Parent | null | undefined, context?: unknown) => node is Node & Predicate<Condition, Node>) &
   *   ((test?: null | undefined) => (node?: unknown, index?: number | null | undefined, parent?: Parent | null | undefined, context?: unknown) => node is Node) &
   *   ((test?: Test) => Check)
   * )}
   */
  /**
   * @param {Test} [test]
   * @returns {Check}
   */
  (function(test) {
    if (test === null || test === void 0) {
      return ok;
    }
    if (typeof test === "function") {
      return castFactory(test);
    }
    if (typeof test === "object") {
      return Array.isArray(test) ? anyFactory(test) : (
        // Cast because `ReadonlyArray` goes into the above but `isArray`
        // narrows to `Array`.
        propertiesFactory(
          /** @type {Props} */
          test
        )
      );
    }
    if (typeof test === "string") {
      return typeFactory(test);
    }
    throw new Error("Expected function, string, or object as test");
  })
);
function anyFactory(tests) {
  const checks = [];
  let index = -1;
  while (++index < tests.length) {
    checks[index] = convert(tests[index]);
  }
  return castFactory(any);
  function any(...parameters) {
    let index2 = -1;
    while (++index2 < checks.length) {
      if (checks[index2].apply(this, parameters)) return true;
    }
    return false;
  }
}
function propertiesFactory(check) {
  const checkAsRecord = (
    /** @type {Record<string, unknown>} */
    check
  );
  return castFactory(all);
  function all(node) {
    const nodeAsRecord = (
      /** @type {Record<string, unknown>} */
      /** @type {unknown} */
      node
    );
    let key;
    for (key in check) {
      if (nodeAsRecord[key] !== checkAsRecord[key]) return false;
    }
    return true;
  }
}
function typeFactory(check) {
  return castFactory(type);
  function type(node) {
    return node && node.type === check;
  }
}
function castFactory(testFunction) {
  return check;
  function check(value, index, parent) {
    return Boolean(
      looksLikeANode(value) && testFunction.call(
        this,
        value,
        typeof index === "number" ? index : void 0,
        parent || void 0
      )
    );
  }
}
function ok() {
  return true;
}
function looksLikeANode(value) {
  return value !== null && typeof value === "object" && "type" in value;
}

// node_modules/unist-util-visit-parents/lib/color.node.js
function color(d) {
  return "\x1B[33m" + d + "\x1B[39m";
}

// node_modules/unist-util-visit-parents/lib/index.js
var empty = [];
var CONTINUE = true;
var EXIT = false;
var SKIP = "skip";
function visitParents(tree, test, visitor, reverse) {
  let check;
  if (typeof test === "function" && typeof visitor !== "function") {
    reverse = visitor;
    visitor = test;
  } else {
    check = test;
  }
  const is2 = convert(check);
  const step = reverse ? -1 : 1;
  factory(tree, void 0, [])();
  function factory(node, index, parents) {
    const value = (
      /** @type {Record<string, unknown>} */
      node && typeof node === "object" ? node : {}
    );
    if (typeof value.type === "string") {
      const name = (
        // `hast`
        typeof value.tagName === "string" ? value.tagName : (
          // `xast`
          typeof value.name === "string" ? value.name : void 0
        )
      );
      Object.defineProperty(visit2, "name", {
        value: "node (" + color(node.type + (name ? "<" + name + ">" : "")) + ")"
      });
    }
    return visit2;
    function visit2() {
      let result = empty;
      let subresult;
      let offset;
      let grandparents;
      if (!test || is2(node, index, parents[parents.length - 1] || void 0)) {
        result = toResult(visitor(node, parents));
        if (result[0] === EXIT) {
          return result;
        }
      }
      if ("children" in node && node.children) {
        const nodeAsParent = (
          /** @type {UnistParent} */
          node
        );
        if (nodeAsParent.children && result[0] !== SKIP) {
          offset = (reverse ? nodeAsParent.children.length : -1) + step;
          grandparents = parents.concat(nodeAsParent);
          while (offset > -1 && offset < nodeAsParent.children.length) {
            const child = nodeAsParent.children[offset];
            subresult = factory(child, offset, grandparents)();
            if (subresult[0] === EXIT) {
              return subresult;
            }
            offset = typeof subresult[1] === "number" ? subresult[1] : offset + step;
          }
        }
      }
      return result;
    }
  }
}
function toResult(value) {
  if (Array.isArray(value)) {
    return value;
  }
  if (typeof value === "number") {
    return [CONTINUE, value];
  }
  return value === null || value === void 0 ? empty : [value];
}

// node_modules/unist-util-visit/lib/index.js
function visit(tree, testOrVisitor, visitorOrReverse, maybeReverse) {
  let reverse;
  let test;
  let visitor;
  {
    test = testOrVisitor;
    visitor = visitorOrReverse;
    reverse = maybeReverse;
  }
  visitParents(tree, test, overload, reverse);
  function overload(node, parents) {
    const parent = parents[parents.length - 1];
    const index = parent ? parent.children.indexOf(node) : void 0;
    return visitor(node, index, parent);
  }
}

// src/transformer.ts
var defaultOptions = {
  languages: ["obsidian-js", "lotus-js"],
  showCode: false,
  defaultHeight: 420,
  jsxgraphVersion: "1.12.2"
};
function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function escapeAttr(text) {
  return escapeHtml(text).replace(/\r?\n/g, "&#10;");
}
function escapeScriptBody(code) {
  return code.replace(/<\/script/gi, "<\\/script");
}
function parsePositiveNumber(value) {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.round(value);
  }
  return void 0;
}
var IFRAME_MOBILE_HEAD = `<meta name="viewport" content="width=device-width, initial-scale=1">
<style data-quartz-lotus-mobile>
*, *::before, *::after { box-sizing: border-box; }
html, body { max-width: 100%; height: auto !important; min-height: 0 !important; overflow-x: hidden; margin: 0; }
#__ql_root { display: flow-root; width: 100%; }
svg, canvas, img { max-width: 100%; height: auto; }
@media (max-width: 520px) {
  #__ql_root { padding: 6px; }
  .row, .controls, .ctrl, .top, .bar, .toolbar,
  [style*="flex-wrap: nowrap"], [style*="flex-wrap:nowrap"] {
    flex-wrap: wrap !important;
  }
  input[type="range"], select, button { max-width: 100%; min-width: 0; }
  .grid, .cards, .stats, .layout, .panel-grid, .cols, .two-col, .three-col {
    grid-template-columns: 1fr !important;
  }
  [style*="grid-template-columns"] {
    grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr)) !important;
  }
}
</style>`;
function buildIframeResizeScript(frameId) {
  return `<script data-quartz-lotus-resize>
(() => {
  const id = ${JSON.stringify(frameId)};
  let last = 0;
  function getRoot() {
    let root = document.getElementById("__ql_root");
    if (!root && document.body) {
      root = document.createElement("div");
      root.id = "__ql_root";
      const children = Array.from(document.body.childNodes);
      for (const child of children) {
        if (child.nodeType === 1 && child.tagName === "SCRIPT") continue;
        root.appendChild(child);
      }
      document.body.insertBefore(root, document.body.firstChild);
    }
    return root;
  }
  function send() {
    const root = getRoot();
    if (!root) return;
    const h = Math.ceil(root.getBoundingClientRect().height);
    if (h > 0 && Math.abs(h - last) > 1) {
      last = h;
      try {
        window.parent.postMessage({ type: "quartz-lotus-resize", id, height: h }, "*");
      } catch (_) {}
    }
  }
  function init() {
    const root = getRoot();
    if (root && typeof ResizeObserver !== "undefined") {
      new ResizeObserver(send).observe(root);
    }
    send();
    setTimeout(send, 80);
    setTimeout(send, 350);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
  window.addEventListener("load", send);
})();
</script>`;
}
function enhanceHtmlWidget(html, frameId) {
  const resizeScript = buildIframeResizeScript(frameId);
  const hasHtmlShell = /<html[\s>]/i.test(html) || /<!doctype/i.test(html);
  if (!hasHtmlShell) {
    return `<!doctype html><html><head><meta charset="utf-8">${IFRAME_MOBILE_HEAD}</head><body><div id="__ql_root">${html}</div>${resizeScript}</body></html>`;
  }
  let out = html;
  if (/<head[\s>]/i.test(out)) {
    out = out.replace(/<head([\s>])/i, `<head$1${IFRAME_MOBILE_HEAD}`);
  } else {
    out = IFRAME_MOBILE_HEAD + out;
  }
  if (/<\/body>/i.test(out)) {
    out = out.replace(/<\/body>/i, `${resizeScript}</body>`);
  } else {
    out += resizeScript;
  }
  return out;
}
function evaluateLotusBlock(code, defaultHeight) {
  const displays = [];
  const display = {
    mime(bundle, maybeValue, maybeOpts) {
      if (typeof bundle === "string") {
        const opts2 = maybeOpts ?? {};
        const height2 = parsePositiveNumber(opts2.height) ?? defaultHeight;
        if (bundle === "text/html" && typeof maybeValue === "string") {
          displays.push({ kind: "html", html: maybeValue, title: opts2.title, height: height2 });
        } else if (bundle === "image/svg+xml" && typeof maybeValue === "string") {
          displays.push({ kind: "svg", svg: maybeValue, title: opts2.title, height: height2 });
        }
        return;
      }
      if (!bundle || typeof bundle !== "object") return;
      const opts = maybeValue && typeof maybeValue === "object" ? maybeValue : {};
      const height = parsePositiveNumber(opts.height) ?? defaultHeight;
      if (typeof bundle["text/html"] === "string") {
        displays.push({ kind: "html", html: bundle["text/html"], title: opts.title, height });
      } else if (typeof bundle["image/svg+xml"] === "string") {
        displays.push({ kind: "svg", svg: bundle["image/svg+xml"], title: opts.title, height });
      }
    },
    html(html, opts = {}) {
      if (typeof html !== "string") return;
      displays.push({
        kind: "html",
        html,
        title: opts.title,
        height: parsePositiveNumber(opts.height) ?? defaultHeight
      });
    },
    svg(svg, opts = {}) {
      if (typeof svg !== "string") return;
      displays.push({
        kind: "svg",
        svg,
        title: opts.title,
        height: parsePositiveNumber(opts.height) ?? defaultHeight
      });
    },
    jsxgraph(cfg = {}, opts = {}) {
      const height = parsePositiveNumber(opts.height) ?? parsePositiveNumber(cfg?.height) ?? defaultHeight;
      displays.push({
        kind: "jsxgraph",
        title: opts.title ?? (typeof cfg?.title === "string" ? cfg.title : void 0),
        height
      });
    }
  };
  const sandbox = {
    display,
    Math,
    Date,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    RegExp,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    encodeURIComponent,
    decodeURIComponent,
    console: {
      log: () => {
      },
      warn: () => {
      },
      error: () => {
      }
    }
  };
  vm.runInNewContext(code, sandbox, { timeout: 2e3 });
  return displays;
}
function renderCodeDetails(code, showCode) {
  if (!showCode) return "";
  if (showCode === "collapsed") {
    return `<details class="quartz-lotus-source"><summary>Ver c\xF3digo / \u05D4\u05E6\u05D2 \u05E7\u05D5\u05D3</summary><pre><code>${escapeHtml(code)}</code></pre></details>`;
  }
  return `<pre class="quartz-lotus-source-open"><code>${escapeHtml(code)}</code></pre>`;
}
function renderDisplaysHtml(displays, rawCode, options) {
  const parts = [];
  let hasJsxGraph = false;
  const baseHash = crypto.createHash("sha1").update(rawCode).digest("hex").slice(0, 10);
  for (let i = 0; i < displays.length; i++) {
    const item = displays[i];
    if (!item) continue;
    const titleHtml = item.title ? `<div class="quartz-lotus-title">${escapeHtml(item.title)}</div>` : "";
    if (item.kind === "html") {
      const frameId = `ql-${baseHash}-${i}`;
      const enhanced = enhanceHtmlWidget(item.html, frameId);
      parts.push(
        `<div class="quartz-lotus-widget">${titleHtml}<iframe class="quartz-lotus-iframe" data-lotus-frame="${frameId}" sandbox="allow-scripts allow-forms allow-popups" referrerpolicy="no-referrer" loading="lazy" style="height:${item.height}px" srcdoc="${escapeAttr(enhanced)}"></iframe></div>`
      );
    } else if (item.kind === "svg") {
      parts.push(
        `<div class="quartz-lotus-widget">${titleHtml}<div class="quartz-lotus-svg" style="min-height:${item.height}px">${item.svg}</div></div>`
      );
    } else if (item.kind === "jsxgraph") {
      hasJsxGraph = true;
      const clampedHeight = `clamp(280px, 85vw, ${item.height}px)`;
      parts.push(
        `<div class="quartz-lotus-widget quartz-lotus-jsxgraph-widget">${titleHtml}<div class="quartz-lotus-jsxgraph-host" data-height="${item.height}" style="height:${clampedHeight}"></div><script type="application/x-lotus-jsxgraph">${escapeScriptBody(rawCode)}</script></div>`
      );
    }
  }
  if (hasJsxGraph && displays.filter((d) => d.kind === "jsxgraph").length > 1) {
    const first = displays.find((d) => d.kind === "jsxgraph");
    const titleHtml = first.title ? `<div class="quartz-lotus-title">${escapeHtml(first.title)}</div>` : "";
    const clampedHeight = `clamp(280px, 85vw, ${first.height}px)`;
    return [
      `<div class="quartz-lotus-widget quartz-lotus-jsxgraph-widget">${titleHtml}<div class="quartz-lotus-jsxgraph-host" data-height="${first.height}" style="height:${clampedHeight}"></div><script type="application/x-lotus-jsxgraph">${escapeScriptBody(rawCode)}</script></div>`,
      renderCodeDetails(rawCode, options.showCode)
    ].filter(Boolean).join("\n");
  }
  const codeHtml = renderCodeDetails(rawCode, options.showCode);
  if (codeHtml) parts.push(codeHtml);
  return parts.join("\n");
}
function remarkLotus(options) {
  const langSet = new Set(options.languages.map((l) => l.toLowerCase()));
  return () => (tree, file) => {
    visit(tree, "code", (node, index, parent) => {
      if (!parent || index === void 0) return;
      const lang = (node.lang ?? "").trim().toLowerCase();
      if (!langSet.has(lang)) return;
      const rawCode = node.value ?? "";
      if (!rawCode.trim()) return;
      try {
        const displays = evaluateLotusBlock(rawCode, options.defaultHeight);
        if (displays.length === 0) return;
        const htmlNode = {
          type: "html",
          value: renderDisplaysHtml(displays, rawCode, options)
        };
        parent.children[index] = htmlNode;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        file.message(`quartz-lotus: skipped block (${message})`);
      }
    });
  };
}
function buildClientRuntime(jsxgraphVersion) {
  const jsUrl = `https://cdn.jsdelivr.net/npm/jsxgraph@${jsxgraphVersion}/distrib/jsxgraphcore.js`;
  const cssUrl = `https://cdn.jsdelivr.net/npm/jsxgraph@${jsxgraphVersion}/distrib/jsxgraph.css`;
  return `(() => {
  const JXG_JS = ${JSON.stringify(jsUrl)};
  const JXG_CSS = ${JSON.stringify(cssUrl)};
  let jxgPromise = null;

  if (!window.__quartzLotusMsgBound) {
    window.__quartzLotusMsgBound = true;
    window.addEventListener('message', (ev) => {
      const data = ev && ev.data;
      if (!data || data.type !== 'quartz-lotus-resize' || typeof data.id !== 'string') return;
      const h = Number(data.height);
      if (!Number.isFinite(h) || h <= 0) return;
      const frame = document.querySelector('iframe[data-lotus-frame="' + CSS.escape(data.id) + '"]');
      if (frame) {
        const clamped = Math.max(120, Math.min(2400, Math.ceil(h) + 2));
        frame.style.height = clamped + 'px';
      }
    });
  }

  function loadJsxGraph() {
    if (window.JXG && window.JXG.JSXGraph) return Promise.resolve(window.JXG);
    if (jxgPromise) return jxgPromise;
    jxgPromise = new Promise((resolve, reject) => {
      if (!document.querySelector('link[data-quartz-lotus-jxg]')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = JXG_CSS;
        link.dataset.quartzLotusJxg = 'true';
        document.head.appendChild(link);
      }
      const script = document.createElement('script');
      script.src = JXG_JS;
      script.async = true;
      script.onload = () => resolve(window.JXG);
      script.onerror = (e) => reject(e);
      document.head.appendChild(script);
    });
    return jxgPromise;
  }

  async function mountJsxGraphWidgets() {
    const widgets = Array.from(document.querySelectorAll('.quartz-lotus-jsxgraph-widget'));
    if (widgets.length === 0) return;

    let JXG;
    try {
      JXG = await loadJsxGraph();
    } catch (err) {
      console.error('[quartz-lotus] Failed to load JSXGraph:', err);
      return;
    }

    const activeBoards = [];
    const observers = [];

    widgets.forEach((widget, idx) => {
      const host = widget.querySelector('.quartz-lotus-jsxgraph-host');
      const codeTag = widget.querySelector('script[type="application/x-lotus-jsxgraph"]');
      if (!host || !codeTag) return;

      host.innerHTML = '';
      const code = codeTag.textContent || '';
      const display = {
        mime() {},
        html() {},
        svg() {},
        jsxgraph(cfg, opts) {
          const box = document.createElement('div');
          const id = 'ql-jxg-' + Date.now() + '-' + idx + '-' + Math.random().toString(36).slice(2, 7);
          box.id = id;
          box.className = 'jxgbox quartz-lotus-jsxgraph-box';
          box.style.height = '100%';
          box.style.width = '100%';
          host.appendChild(box);

          const boardOpts = Object.assign(
            {
              boundingbox: Array.isArray(cfg && cfg.boundingbox) ? cfg.boundingbox : [-5, 5, 5, -5],
              axis: (cfg && cfg.axis) !== false,
              showCopyright: false,
              showNavigation: true,
            },
            (cfg && cfg.board) || {},
          );
          const board = JXG.JSXGraph.initBoard(id, boardOpts);
          activeBoards.push(board);

          const objects = Array.isArray(cfg && cfg.objects) ? cfg.objects : [];
          for (const obj of objects) {
            if (!obj || typeof obj.type !== 'string') continue;
            const args = Array.isArray(obj.args)
              ? obj.args
              : Array.isArray(obj.parameters)
                ? obj.parameters
                : [];
            const attrs = (obj.attributes && typeof obj.attributes === 'object')
              ? obj.attributes
              : (obj.options && typeof obj.options === 'object')
                ? obj.options
                : {};
            try {
              board.create(obj.type, args, attrs);
            } catch (e) {
              console.warn('[quartz-lotus] JSXGraph create error:', obj.type, e);
            }
          }

          if (typeof ResizeObserver !== 'undefined') {
            const ro = new ResizeObserver(() => {
              const rect = host.getBoundingClientRect();
              if (rect.width > 0 && rect.height > 0 && typeof board.resizeContainer === 'function') {
                board.resizeContainer(Math.round(rect.width), Math.round(rect.height));
              }
            });
            ro.observe(host);
            observers.push(ro);
          }
        },
      };

      try {
        const fn = new Function('display', 'JXG', code);
        fn(display, JXG);
      } catch (err) {
        console.error('[quartz-lotus] Error executing JSXGraph block:', err);
        host.innerHTML = '<pre style="color:#b91c1c;padding:12px;">JSXGraph render error: ' + String(err) + '</pre>';
      }
    });

    if (typeof window.addCleanup === 'function') {
      window.addCleanup(() => {
        for (const ro of observers) {
          try { ro.disconnect(); } catch (_) {}
        }
        for (const b of activeBoards) {
          try { JXG.JSXGraph.freeBoard(b); } catch (_) {}
        }
      });
    }
  }

  document.addEventListener('nav', () => {
    mountJsxGraphWidgets();
  });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountJsxGraphWidgets, { once: true });
  } else {
    mountJsxGraphWidgets();
  }
})();`;
}
var LOTUS_CSS = `
.quartz-lotus-widget {
  margin: 1.25rem 0;
  border: 1px solid var(--lightgray);
  border-radius: 12px;
  overflow: hidden;
  background: var(--light);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
  max-width: 100%;
}
.quartz-lotus-title {
  padding: 0.55rem 0.9rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--darkgray);
  background: var(--lightgray);
  border-bottom: 1px solid var(--lightgray);
  word-break: break-word;
}
.quartz-lotus-iframe {
  display: block;
  width: 100%;
  border: 0;
  background: #ffffff;
  transition: height 120ms ease;
}
.quartz-lotus-jsxgraph-host {
  width: 100%;
  background: #ffffff;
  touch-action: none;
}
.quartz-lotus-jsxgraph-box {
  width: 100%;
  height: 100%;
  border: 0 !important;
  border-radius: 0 !important;
  background: #ffffff;
  touch-action: none;
}
.quartz-lotus-source {
  margin: -0.75rem 0 1.25rem 0;
  font-size: 0.85rem;
}
.quartz-lotus-source summary {
  cursor: pointer;
  color: var(--gray);
  user-select: none;
}
`;
var Lotus = (userOptions) => {
  const options = { ...defaultOptions, ...userOptions };
  return {
    name: "Lotus",
    markdownPlugins() {
      return [remarkLotus(options)];
    },
    externalResources() {
      return {
        css: [
          {
            content: LOTUS_CSS,
            inline: true
          }
        ],
        js: [
          {
            contentType: "inline",
            loadTime: "afterDOMReady",
            script: buildClientRuntime(options.jsxgraphVersion)
          }
        ],
        additionalHead: []
      };
    }
  };
};
var LotusTransformer = Lotus;
var transformer_default = Lotus;

export { Lotus, LotusTransformer, transformer_default as default };
//# sourceMappingURL=index.js.map
//# sourceMappingURL=index.js.map