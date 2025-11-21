// miniprogram/utils/markdown-renderer/renderers/heading/HeadingRenderer.ts

import { BaseRenderer } from '../base/BaseRenderer'
import { TowxmlNode, Layout, RenderOptions } from '../../types'
import { NodeMatcher } from '../../helpers/NodeMatcher'

export class HeadingRenderer extends BaseRenderer {
  static matches(node: TowxmlNode): boolean {
    return NodeMatcher.isHeading(node)
  }

  protected renderInternal(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout {

    const tag = node.tag || ''
    let level = 1
    if (tag.startsWith('h')) {
      level = parseInt(tag.replace('h', '')) || 1
    } else {
      const className = (node.attr?.class || '') as string
      const m = className.match(/\bh2w__h([1-6])\b/)
      if (m) level = parseInt(m[1]) || 1
    }

    const scaleMap: { [key: number]: number } = {
      1: 1.8,
      2: 1.5,
      3: 1.3,
      4: 1.2,
      5: 1.1,
      6: 1.0
    }
    const scale = scaleMap[level] || 1.0
    const fontSize = this.context.styles.baseFontSize * scale
    const gapPx = this.context.styles.baseFontSize * (this.context.styles.lineGap ?? 0)
    const color =
      this.context.styles.colors[`h${level}` as keyof typeof this.context.styles.colors] ||
      this.context.styles.colors.text

    // 设置样式
    this.context.ctx.font = `bold ${fontSize}px ${this.context.styles.fonts.bold}`
    this.context.ctx.fillStyle = color
    // 标题尾部为视觉内容增加的额外间距
    const trailing = fontSize * this.context.styles.spacing.heading
    
    // 渲染文本
    const rawText = this.context.getNodeText(node)
    // 忽略换行：将标题中的换行符（及其两侧空白）规整为单个空格
    const text = rawText.replace(/\s*\n+\s*/g, ' ')

    const y = this.context.wrapText(text, layout.x, layout.y, layout.maxWidth, gapPx)

    const newY = options?.nextSibling ? y + trailing : y

    this.debugRender(layout.x, layout.y, layout.maxWidth, newY - layout.y, this.context.styles.colors.debugBorder?.heading)

    // 块级元素：重置 x 坐标、lineStartX 和 maxWidth 到原始布局
    const lineStartX = layout.lineStartX ?? layout.x
    return { ...layout, x: lineStartX, y: newY, lineStartX: lineStartX, maxWidth: layout.maxWidth }
  }
}

