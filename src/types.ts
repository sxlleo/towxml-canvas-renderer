// miniprogram/utils/markdown-renderer/types.ts

// 定义节点类型
export interface TowxmlNode {
  tag?: string
  text?: string
  child?: TowxmlNode[]
  attr?: any
  [key: string]: any
}

// 渲染样式配置
export interface RenderStyles {
  padding: number
  baseFontSize: number
  lineHeight: number
  // 每行额外留白比例（相对当前字体字号），用于改善行间距视觉
  lineGap?: number
  colors: {
    text: string
    background: string
    h1: string
    h2: string
    h3: string
    h4: string
    h5: string
    h6: string
    codeBackground: string
    codeText: string
    quoteBorder: string
    quoteText: string
    listBullet: string
    tableBorder: string
    tableHeaderBg: string
    tableHeaderText: string
    tableCellText: string
    hr: string
    imagePlaceholderBg?: string
    imagePlaceholderBorder?: string
    imagePlaceholderText?: string
    // 调试边框颜色（用于 __debugInlineTextBoxes 模式，不同渲染器使用不同颜色以便区分）
    debugBorder?: {
      paragraph?: string  // 段落调试边框颜色
      heading?: string    // 标题调试边框颜色
      blockquote?: string // 引用调试边框颜色
      linebreak?: string  // 换行调试边框颜色
      inlineText?: string // 行内文本调试边框颜色
      list?: string       // 列表调试边框颜色
      listItem?: string   // 列表项调试边框颜色
      htmlTag?: string    // HTML 标签调试边框颜色
      preCodeBlock?: string // 代码块调试边框颜色
    }
  }
  fonts: {
    normal: string
    bold: string
    italic: string
    code: string
  }
  spacing: {
    paragraph: number
    heading: number
    list: number
    code: number
    table: number
    blockquote: number
    image?: number
  }
}

// 渲染扩展选项（非布局属性）
export interface RenderOptions {
  // 同级下一个兄弟节点（用于如末尾换行符跳过渲染等场景）
  nextSibling?: TowxmlNode
  // 强制间距（用于如列表项、块级标签等场景）
  forcedChildrenSpacing?: number
  // 列表上下文：有序/无序
  listType?: 'ul' | 'ol'
  // 有序列表当前项序号（从 1 开始）
  listIndex?: number
}

// 布局信息
export interface Layout {
  x: number
  y: number
  maxWidth: number
  // 当前行起点（用于行内换行时从该位置起算）
  lineStartX?: number
  // 额外高度（用于文本节点，表示文本高度）
  additionalHeight?: number
}

// 渲染结果
export interface RenderResult {
  height: number
  success: boolean
  error?: string
}

// 渲染上下文（包含所有渲染器需要的共享状态）
export interface RenderContext {
  ctx: any // CanvasRenderingContext2D
  styles: RenderStyles
  canvasWidth: number
  canvasHeight: number
  renderNode: (node: TowxmlNode, layout: Layout, options?: RenderOptions) => Layout
  saveState: () => void
  restoreState: () => void
  wrapText: (text: string, x: number, y: number, maxWidth: number, lineHeight: number) => number
  wrapInlineText: (
    text: string,
    x: number,
    y: number,
    lineStartX: number,
    maxWidth: number,
    gap: number
  ) => { x: number; y: number; additionalHeight?: number }
  calculateTextHeight: (text: string, maxWidth: number, lineHeight: number) => number
  getNodeText: (node: TowxmlNode) => string
  findNextNonLineBreakNode: (nodes: TowxmlNode[], startIndex: number) => TowxmlNode | undefined
}

