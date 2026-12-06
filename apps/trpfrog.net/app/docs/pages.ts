import howToMakeCodeBlockComponents from '@/markdown/code-block-components/README.md?raw'
import markdownReadme from '@/markdown/README.md?raw'

// slug: Markdown source, bundled at build time
export const docsSources: Record<string, string> = {
  markdown: markdownReadme,
  'how-to-make-code-block-components': howToMakeCodeBlockComponents,
}
