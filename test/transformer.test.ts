import { describe, expect, it } from "vitest";
import { unified } from "unified";
import remarkParse from "remark-parse";
import type { Html, Root } from "mdast";
import { Lotus } from "../src/transformer";

function transform(markdown: string, options?: Parameters<typeof Lotus>[0]): Root {
  const plugin = Lotus(options);
  const remarkPlugins = plugin.markdownPlugins ? plugin.markdownPlugins({} as never) : [];
  const processor = unified().use(remarkParse);
  for (const p of remarkPlugins) {
    processor.use(p as never);
  }
  const tree = processor.parse(markdown);
  return processor.runSync(tree) as Root;
}

describe("Lotus Quartz v5 Transformer", () => {
  it("transforms display.mime text/html into a sandboxed iframe and hides raw code", () => {
    const md = [
      "```obsidian-js",
      'const html = "<div>Hello Lotus</div>";',
      'display.mime({ "text/html": html }, { title: "Demo Widget", height: 320 });',
      "```",
    ].join("\n");

    const tree = transform(md);
    expect(tree.children).toHaveLength(1);
    const node = tree.children[0] as Html;
    expect(node.type).toBe("html");
    expect(node.value).toContain("quartz-lotus-iframe");
    expect(node.value).toContain("data-lotus-frame=");
    expect(node.value).toContain("quartz-lotus-resize");
    expect(node.value).toContain("viewport");
    expect(node.value).toContain("Demo Widget");
    expect(node.value).toContain("height:320px");
    expect(node.value).toContain("Hello Lotus");
    expect(node.value).not.toContain("quartz-lotus-source");
  });

  it("transforms display.jsxgraph into a client-mounted JSXGraph host", () => {
    const md = [
      "```obsidian-js",
      "display.jsxgraph({ boundingbox: [-5, 5, 5, -5], objects: [] }, { title: 'Parabola', height: 400 });",
      "```",
    ].join("\n");

    const tree = transform(md);
    const node = tree.children[0] as Html;
    expect(node.type).toBe("html");
    expect(node.value).toContain("quartz-lotus-jsxgraph-host");
    expect(node.value).toContain('type="application/x-lotus-jsxgraph"');
    expect(node.value).toContain("Parabola");
    expect(node.value).toContain("clamp(280px, 85vw, 400px)");
  });

  it("leaves non-Lotus code blocks untouched", () => {
    const md = ["```python", "print('hello')", "```"].join("\n");
    const tree = transform(md);
    expect(tree.children[0]?.type).toBe("code");
  });

  it("includes collapsible source code when showCode is 'collapsed'", () => {
    const md = [
      "```obsidian-js",
      'display.html("<p>Hi</p>");',
      "```",
    ].join("\n");

    const tree = transform(md, { showCode: "collapsed" });
    const node = tree.children[0] as Html;
    expect(node.value).toContain("<details class=\"quartz-lotus-source\">");
  });
});
