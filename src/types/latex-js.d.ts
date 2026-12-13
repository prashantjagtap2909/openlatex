declare module "latex.js" {
  export class Generator {
    domFragment(): Node;
  }

  export class HtmlGenerator extends Generator {
    constructor(options?: Record<string, unknown>);
  }

  export function parse(source: string, options: { generator: HtmlGenerator }): HtmlGenerator;

  export class SyntaxError extends Error {}

  export const LaTeXJSComponent: unknown;
  export const he: unknown;
}
