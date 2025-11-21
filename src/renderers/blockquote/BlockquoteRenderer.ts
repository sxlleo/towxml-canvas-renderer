// miniprogram/utils/markdown-renderer/renderers/blockquote/BlockquoteRenderer.ts

import { BaseRenderer } from '../base/BaseRenderer'
import { TowxmlNode, Layout, RenderOptions } from '../../types'
import { NodeMatcher } from '../../helpers/NodeMatcher'

export class BlockquoteRenderer extends BaseRenderer {
  static matches(node: TowxmlNode): boolean {
    return NodeMatcher.isBlockquote(node)
  }

  protected renderInternal(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout {
    const children = node.child || []
    const fontSize = this.context.styles.baseFontSize
    const indent = 20
    const borderWidth = 4
    const borderOffset = 6 // 竖线距离内容起点的偏移
    const borderX = layout.x + borderOffset
    // 用基础字体度量，确保竖线顶部与文本可视顶部对齐
    this.context.ctx.font = `normal ${this.context.styles.baseFontSize}px ${this.context.styles.fonts.normal}`

    // 设置引用文本颜色并缩进
    this.context.ctx.fillStyle = this.context.styles.colors.quoteText
    let currentLayout: Layout = {
      ...layout,
      x: layout.x + indent,
      maxWidth: layout.maxWidth - indent,
      lineStartX: (layout.lineStartX ?? layout.x) + indent
    }

    // 设置 blockquote 基础字体为斜体
    this.context.ctx.font = `italic ${this.context.styles.baseFontSize}px ${this.context.styles.fonts.italic}`

    // 递归渲染子节点
    const quoteOptions: RenderOptions = {
      ...options,
      forcedChildrenSpacing: 0,
    }
    for (let i = 0; i < children.length; i++) {
      const child = children[i]
      // 查找下一个非 LineBreakRenderer 的节点
      const nextChild = this.context.findNextNonLineBreakNode(children, i + 1)
      const childOptions: RenderOptions = {
        ...quoteOptions,
        nextSibling: nextChild
      }
      currentLayout = this.context.renderNode(child, currentLayout, childOptions)
    }

    // 竖线与文字垂直对齐：让竖线高度等于内容高度，并与内容同顶同底
    const barHeight = currentLayout.y - layout.y
    this.context.ctx.fillStyle = this.context.styles.colors.quoteBorder
    this.context.ctx.fillRect(borderX, layout.y, borderWidth, barHeight)

    // 恢复正文颜色
    this.context.ctx.fillStyle = this.context.styles.colors.text

    // 若同级存在下一个节点，则为块级引用在底部预留额外间距
    if (options?.nextSibling) {
      currentLayout.y += fontSize * this.context.styles.spacing.blockquote
    }

    // 块级元素：重置 x 坐标、lineStartX 和 maxWidth 到原始布局
    const lineStartX = layout.lineStartX ?? layout.x
    currentLayout.x = lineStartX
    currentLayout.lineStartX = lineStartX
    currentLayout.maxWidth = layout.maxWidth

    this.debugRender(layout.x, layout.y, layout.maxWidth, currentLayout.y - layout.y, this.context.styles.colors.debugBorder?.blockquote)

    return currentLayout
  }
}

