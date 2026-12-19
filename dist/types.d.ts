export { BuildCtx, CSSResource, JSResource, QuartzPluginData, QuartzTransformerPlugin, QuartzTransformerPluginInstance, StaticResources } from '@quartz-community/types';

interface LotusTransformerOptions {
    /** Fenced code block languages to intercept as Lotus blocks. */
    languages: string[];
    /** Whether to show source code: false (hide), "collapsed" (<details>), or true. */
    showCode: boolean | "collapsed";
    /** Default display height in pixels when a block omits height. */
    defaultHeight: number;
    /** JSXGraph CDN version for interactive boards. */
    jsxgraphVersion: string;
}

export type { LotusTransformerOptions };
