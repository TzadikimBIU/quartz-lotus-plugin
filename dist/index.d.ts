import { QuartzTransformerPlugin } from '@quartz-community/types';
export { QuartzTransformerPlugin, QuartzTransformerPluginInstance } from '@quartz-community/types';
import { LotusTransformerOptions } from './types.js';

declare const Lotus: QuartzTransformerPlugin<Partial<LotusTransformerOptions>>;
declare const LotusTransformer: QuartzTransformerPlugin<Partial<LotusTransformerOptions>>;

export { Lotus, LotusTransformer, LotusTransformerOptions, Lotus as default };
