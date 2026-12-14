import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';

// Keep published footnote links (#fn:1 and #fnref:1) and the original endnote layout.
const footnotes = {
  // Astro hashes plugin names but not visitor functions when caching rendered posts.
  // Bump this version when the generated footnote markup changes.
  name: 'footnotes-v4',
  text(node, ctx) {
    if (!node.value.endsWith(' ')) return;
    const next = ctx.parent(node).children[ctx.indexOf(node) + 1];
    if (next?.properties?.dataFootnoteBackref !== undefined) {
      ctx.setField(node, 'value', node.value.slice(0, -1) + '\u00a0');
    }
  },
  element: {
    filter: ['section', 'li', 'a'],
    visit(node, ctx) {
      const props = node.properties;
      const legacyId = id => id.replace('user-content-fnref-', 'fnref:').replace('user-content-fn-', 'fn:');
      if (props.dataFootnotes) {
        ctx.setField(node, 'tagName', 'div');
        ctx.setProperty(node, 'role', 'doc-endnotes');
        ctx.setProperty(node, 'ariaLabel', 'Footnotes');
        ctx.removeChildAt(node, 0); // Default heading
      } else if (props.dataFootnoteRef) {
        ctx.setProperty(ctx.parent(node), 'id', legacyId(props.id));
        ctx.setProperty(ctx.parent(node), 'tabIndex', -1);
        ctx.setField(node, 'properties', {
          href: legacyId(props.href), className: ['footnote'], rel: ['footnote'], role: 'doc-noteref',
          ariaLabel: `Read footnote ${node.children[0].value}`,
        });
      } else if (props.id?.startsWith('user-content-fn-')) {
        ctx.setProperty(node, 'id', legacyId(props.id));
        ctx.setProperty(node, 'tabIndex', -1);
      } else if ('dataFootnoteBackref' in props) {
        ctx.setProperty(node, 'href', legacyId(props.href));
        ctx.setProperty(node, 'className', ['reversefootnote']);
        ctx.setProperty(node, 'role', 'doc-backlink');
        // Feed readers get the label. The site draws the return arrow in CSS.
        ctx.setField(node, 'children', [{
          type: 'element', tagName: 'span', properties: {},
          children: [{ type: 'text', value: props.ariaLabel }],
        }]);
      }
    },
  },
};

export default defineConfig({
  site: 'https://quinnpollock.net',
  devToolbar: { enabled: false },
  markdown: {
    processor: satteri({ features: { attributes: true }, hastPlugins: [footnotes] }),
  },
});
