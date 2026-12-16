import { parseTitleAndBody } from '@trpfrog.net/posts/parser'

import { SvgDiagram } from '@/components/utils/SvgDiagram'

import type { CustomCodeBlockComponent } from '../types'

export const svgDiagramCCBC: CustomCodeBlockComponent = {
  Component: ({ markdown }) => <SvgDiagram {...parseTitleAndBody(markdown)} />,
}
