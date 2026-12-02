import type {
  EdgeForm,
  EdgeFormMap,
  EdgeKind,
  EdgeMap,
  EdgeSide,
  EnsembleMode,
} from './types.ts'

/** Default main-character silhouette: L0 central diagram, head tab on top. */
/** Canonical hero pose: head tab, left slot, mild right tab, smooth bottom. */
export const DEFAULT_EDGES: EdgeMap = {
  top: 'output',
  right: 'output',
  bottom: 'flat',
  left: 'input',
}

export const FLAT_EDGES: EdgeMap = {
  top: 'flat',
  right: 'flat',
  bottom: 'flat',
  left: 'flat',
}

/** IP-facing aliases: concave = input (socket), convex = output (tab). */
export const EDGE_FORM_TO_KIND: Record<EdgeForm, EdgeKind> = {
  concave: 'input',
  convex: 'output',
  flat: 'flat',
}

export const EDGE_KIND_TO_FORM: Record<EdgeKind, EdgeForm> = {
  input: 'concave',
  output: 'convex',
  flat: 'flat',
}

export const EDGE_SIDES: EdgeSide[] = ['top', 'right', 'bottom', 'left']

export const EDGE_SIDE_LABEL: Record<EdgeSide, string> = {
  top: '上',
  right: '右',
  bottom: '下',
  left: '左',
}

export const EDGE_FORM_LABEL: Record<EdgeForm, string> = {
  convex: '凸',
  concave: '凹',
  flat: '平',
}

export const EDGE_FORMS: EdgeForm[] = ['convex', 'concave', 'flat']

export function formToKind(form: EdgeForm): EdgeKind {
  return EDGE_FORM_TO_KIND[form]
}

export function kindToForm(kind: EdgeKind): EdgeForm {
  return EDGE_KIND_TO_FORM[kind]
}

export function edgesFromForms(forms: EdgeFormMap): EdgeMap {
  return {
    top: formToKind(forms.top),
    right: formToKind(forms.right),
    bottom: formToKind(forms.bottom),
    left: formToKind(forms.left),
  }
}

export function formsFromEdges(edges: EdgeMap): EdgeFormMap {
  return {
    top: kindToForm(edges.top),
    right: kindToForm(edges.right),
    bottom: kindToForm(edges.bottom),
    left: kindToForm(edges.left),
  }
}

/** Official hero: top tab, left socket, right tab, flat bottom. */
export const DEFAULT_FORMS: EdgeFormMap = formsFromEdges(DEFAULT_EDGES)

/**
 * The six official flat silhouettes — only the four-edge variable changes.
 * Official hero (flat bottom) is `DEFAULT_FORMS`, not in this sheet.
 */
export const SHEET_FORM_PRESETS: {
  id: string
  label: string
  forms: EdgeFormMap
}[] = [
  { id: 'p0', label: '四凸', forms: { top: 'convex', right: 'convex', bottom: 'convex', left: 'convex' } },
  { id: 'p1', label: '底凹', forms: { top: 'convex', right: 'convex', bottom: 'concave', left: 'convex' } },
  { id: 'p2', label: '左底凹', forms: { top: 'convex', right: 'convex', bottom: 'concave', left: 'concave' } },
  { id: 'p3', label: '上下凹', forms: { top: 'concave', right: 'convex', bottom: 'concave', left: 'convex' } },
  { id: 'p4', label: '三凹顶凸', forms: { top: 'convex', right: 'concave', bottom: 'concave', left: 'concave' } },
  { id: 'p5', label: '四凹', forms: { top: 'concave', right: 'concave', bottom: 'concave', left: 'concave' } },
]

export function invertKind(kind: EdgeKind): EdgeKind {
  if (kind === 'output') return 'input'
  if (kind === 'input') return 'output'
  return 'flat'
}

export const OPPOSITE_SIDE: Record<EdgeSide, EdgeSide> = {
  top: 'bottom',
  right: 'left',
  bottom: 'top',
  left: 'right',
}

export function edgesWith(
  base: EdgeMap,
  patch: Partial<EdgeMap>,
): EdgeMap {
  return { ...base, ...patch }
}

/**
 * Bite pair: two pieces share one edge. Seam sits on that shared edge,
 * flush, no gap. Default horizontal bite (left.output ↔ right.input).
 */
export function bitePair(shared: 'horizontal' | 'vertical' = 'horizontal'): {
  a: EdgeMap
  b: EdgeMap
} {
  if (shared === 'vertical') {
    return {
      a: edgesWith(DEFAULT_EDGES, { bottom: 'output' }),
      b: edgesWith(DEFAULT_EDGES, { top: 'input' }),
    }
  }
  return {
    a: edgesWith(DEFAULT_EDGES, { right: 'output' }),
    b: edgesWith(DEFAULT_EDGES, { left: 'input' }),
  }
}

/**
 * 2×2 array. Inner edges bite; outer interfaces stay open (not flattened).
 *
 *   TL —output— TR
 *   |            |
 *  output      output
 *   |            |
 *   BL —output— BR
 */
export function array2x2(): {
  tl: EdgeMap
  tr: EdgeMap
  bl: EdgeMap
  br: EdgeMap
} {
  return {
    tl: { top: 'output', left: 'input', right: 'output', bottom: 'output' },
    tr: { top: 'output', left: 'input', right: 'output', bottom: 'output' },
    bl: { top: 'input', left: 'input', right: 'output', bottom: 'input' },
    br: { top: 'input', left: 'input', right: 'output', bottom: 'input' },
  }
}

export const ENSEMBLE_META: Record<
  EnsembleMode,
  { label: string; hint: string }
> = {
  bite: { label: '协作 Agent', hint: '双人咬合 · 多人协同、任务分配' },
  array: { label: '阵列', hint: '2×2 咬合，外圈接口保持开放' },
  stack: { label: '协作场景', hint: '多色有机堆叠，可出现背面' },
}
