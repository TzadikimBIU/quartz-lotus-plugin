import vm from "node:vm";
import type { PluggableList, Plugin } from "unified";
import type { Code, Html, Root as MdastRoot } from "mdast";
import type { VFile } from "vfile";
import { visit } from "unist-util-visit";
import type { QuartzTransformerPlugin } from "@quartz-community/types";
import type { LotusTransformerOptions } from "./types";

const defaultOptions: LotusTransformerOptions = {
  languages: ["obsidian-js", "lotus-js"],
  showCode: false,
  defaultHeight: 420,
  jsxgraphVersion: "1.12.2",
};

interface DisplayOptions {
  title?: string;
  height?: number;
  width?: number;
}

type CapturedDisplay =
  | { kind: "html"; html: string; title?: string; height: number }
  | { kind: "svg"; svg: string; title?: string; height: number }
  | { kind: "jsxgraph"; title?: string; height: number };

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeAttr(text: string): string {
  return escapeHtml(text).replace(/\r?\n/g, "&#10;");
}

function escapeScriptBody(code: string): string {
  return code.replace(/<\/script/gi, "<\\/script");
}

function parsePositiveNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.round(value);
  }
  return undefined;
}

function evaluateLotusBlock(code: string, defaultHeight: number): CapturedDisplay[] {
  const displays: CapturedDisplay[] = [];

  const display = {
    mime(bundle: Record<string, unknown> | string, maybeValue?: unknown, maybeOpts?: DisplayOptions) {
      // Support standard Lotus display.mime({ "text/html": ... }, opts)
      // and gracefully tolerate 3-arg display.mime("text/html", html, opts).
      if (typeof bundle === "string") {
        const opts = maybeOpts ?? {};
        const height = parsePositiveNumber(opts.height) ?? defaultHeight;
        if (bundle === "text/html" && typeof maybeValue === "string") {
          displays.push({ kind: "html", html: maybeValue, title: opts.title, height });
        } else if (bundle === "image/svg+xml" && typeof maybeValue === "string") {
          displays.push({ kind: "svg", svg: maybeValue, title: opts.title, height });
        }
        return;
      }

      if (!bundle || typeof bundle !== "object") return;
      const opts = (maybeValue && typeof maybeValue === "object" ? maybeValue : {}) as DisplayOptions;
      const height = parsePositiveNumber(opts.height) ?? defaultHeight;

      if (typeof bundle["text/html"] === "string") {
        displays.push({ kind: "html", html: bundle["text/html"], title: opts.title, height });
      } else if (typeof bundle["image/svg+xml"] === "string") {
        displays.push({ kind: "svg", svg: bundle["image/svg+xml"], title: opts.title, height });
      }
    },
    html(html: string, opts: DisplayOptions = {}) {
      if (typeof html !== "string") return;
      displays.push({
        kind: "html",
        html,
        title: opts.title,
        height: parsePositiveNumber(opts.height) ?? defaultHeight,
      });
    },
    svg(svg: string, opts: DisplayOptions = {}) {
      if (typeof svg !== "string") return;
      displays.push({
        kind: "svg",
        svg,
        title: opts.title,
        height: parsePositiveNumber(opts.height) ?? defaultHeight,
      });
    },
    jsxgraph(cfg: Record<string, unknown> = {}, opts: DisplayOptions = {}) {
      const height =
        parsePositiveNumber(opts.height) ??
        parsePositiveNumber(cfg?.height) ??
        defaultHeight;
      displays.push({
        kind: "jsxgraph",
        title: opts.title ?? (typeof cfg?.title === "string" ? cfg.title : undefined),
        height,
      });
    },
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
      log: () => {},
      warn: () => {},
      error: () => {},
    },
  };

  vm.runInNewContext(code, sandbox, { timeout: 2000 });
  return displays;
}

function renderCodeDetails(code: string, showCode: LotusTransformerOptions["showCode"]): string {
  if (!showCode) return "";
  if (showCode === "collapsed") {
    return `<details class="quartz-lotus-source"><summary>Ver código / הצג קוד</summary><pre><code>${escapeHtml(code)}</code></pre></details>`;
  }
  return `<pre class="quartz-lotus-source-open"><code>${escapeHtml(code)}</code></pre>`;
}

function renderDisplaysHtml(
  displays: CapturedDisplay[],
  rawCode: string,
  options: LotusTransformerOptions,
): string {
  const parts: string[] = [];
  let hasJsxGraph = false;

  for (const item of displays) {
    const titleHtml = item.title
      ? `<div class="quartz-lotus-title">${escapeHtml(item.title)}</div>`
      : "";

    if (item.kind === "html") {
      parts.push(
        `<div class="quartz-lotus-widget">${titleHtml}<iframe class="quartz-lotus-iframe" sandbox="allow-scripts allow-forms allow-popups" referrerpolicy="no-referrer" loading="lazy" style="height:${item.height}px" srcdoc="${escapeAttr(item.html)}"></iframe></div>`,
      );
    } else if (item.kind === "svg") {
      parts.push(
        `<div class="quartz-lotus-widget">${titleHtml}<div class="quartz-lotus-svg" style="min-height:${item.height}px">${item.svg}</div></div>`,
      );
    } else if (item.kind === "jsxgraph") {
      hasJsxGraph = true;
      parts.push(
        `<div class="quartz-lotus-widget quartz-lotus-jsxgraph-widget">${titleHtml}<div class="quartz-lotus-jsxgraph-host" data-height="${item.height}" style="height:${item.height}px"></div><script type="application/x-lotus-jsxgraph">${escapeScriptBody(rawCode)}</script></div>`,
      );
    }
  }

  // Avoid duplicating the JSXGraph script if a single block called display.jsxgraph multiple times
  if (hasJsxGraph && displays.filter((d) => d.kind === "jsxgraph").length > 1) {
    const first = displays.find((d) => d.kind === "jsxgraph") as Extract<
      CapturedDisplay,
      { kind: "jsxgraph" }
    >;
    const titleHtml = first.title
      ? `<div class="quartz-lotus-title">${escapeHtml(first.title)}</div>`
      : "";
    return [
      `<div class="quartz-lotus-widget quartz-lotus-jsxgraph-widget">${titleHtml}<div class="quartz-lotus-jsxgraph-host" data-height="${first.height}" style="height:${first.height}px"></div><script type="application/x-lotus-jsxgraph">${escapeScriptBody(rawCode)}</script></div>`,
      renderCodeDetails(rawCode, options.showCode),
    ]
      .filter(Boolean)
      .join("\n");
  }

  const codeHtml = renderCodeDetails(rawCode, options.showCode);
  if (codeHtml) parts.push(codeHtml);
  return parts.join("\n");
}

function remarkLotus(options: LotusTransformerOptions): Plugin<[], MdastRoot> {
  const langSet = new Set(options.languages.map((l) => l.toLowerCase()));

  return () => (tree: MdastRoot, file: VFile) => {
    visit(tree, "code", (node: Code, index, parent) => {
      if (!parent || index === undefined) return;
      const lang = (node.lang ?? "").trim().toLowerCase();
      if (!langSet.has(lang)) return;

      const rawCode = node.value ?? "";
      if (!rawCode.trim()) return;

      try {
        const displays = evaluateLotusBlock(rawCode, options.defaultHeight);
        if (displays.length === 0) return;

        const htmlNode: Html = {
          type: "html",
          value: renderDisplaysHtml(displays, rawCode, options),
        };
        parent.children[index] = htmlNode;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        file.message(`quartz-lotus: skipped block (${message})`);
      }
    });
  };
}

function buildClientRuntime(jsxgraphVersion: string): string {
  const jsUrl = `https://cdn.jsdelivr.net/npm/jsxgraph@${jsxgraphVersion}/distrib/jsxgraphcore.js`;
  const cssUrl = `https://cdn.jsdelivr.net/npm/jsxgraph@${jsxgraphVersion}/distrib/jsxgraph.css`;

  return `(() => {
  const JXG_JS = ${JSON.stringify(jsUrl)};
  const JXG_CSS = ${JSON.stringify(cssUrl)};
  let jxgPromise = null;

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
          const h = (opts && opts.height) || (cfg && cfg.height) || Number(host.dataset.height) || 420;
          box.style.height = h + 'px';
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
        for (const b of activeBoards) {
          try {
            JXG.JSXGraph.freeBoard(b);
          } catch (_) {}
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

const LOTUS_CSS = `
.quartz-lotus-widget {
  margin: 1.25rem 0;
  border: 1px solid var(--lightgray);
  border-radius: 12px;
  overflow: hidden;
  background: var(--light);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
}
.quartz-lotus-title {
  padding: 0.55rem 0.9rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--darkgray);
  background: var(--lightgray);
  border-bottom: 1px solid var(--lightgray);
}
.quartz-lotus-iframe {
  display: block;
  width: 100%;
  border: 0;
  background: #ffffff;
}
.quartz-lotus-jsxgraph-host {
  width: 100%;
  background: #ffffff;
}
.quartz-lotus-jsxgraph-box {
  width: 100%;
  border: 0 !important;
  border-radius: 0 !important;
  background: #ffffff;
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

export const Lotus: QuartzTransformerPlugin<Partial<LotusTransformerOptions>> = (
  userOptions?: Partial<LotusTransformerOptions>,
) => {
  const options: LotusTransformerOptions = { ...defaultOptions, ...userOptions };
  return {
    name: "Lotus",
    markdownPlugins(): PluggableList {
      return [remarkLotus(options)];
    },
    externalResources() {
      return {
        css: [
          {
            content: LOTUS_CSS,
            inline: true,
          },
        ],
        js: [
          {
            contentType: "inline",
            loadTime: "afterDOMReady",
            script: buildClientRuntime(options.jsxgraphVersion),
          },
        ],
        additionalHead: [],
      };
    },
  };
};

export const LotusTransformer = Lotus;
export default Lotus;
