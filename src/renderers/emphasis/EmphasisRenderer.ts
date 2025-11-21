// miniprogram/utils/markdown-renderer/renderers/emphasis/EmphasisRenderer.ts

import { BaseRenderer } from '../base/BaseRenderer'
import { TowxmlNode, Layout, RenderOptions } from '../../types'
import { NodeMatcher } from '../../helpers/NodeMatcher'

export class EmphasisRenderer extends BaseRenderer {
  static matches(node: TowxmlNode): boolean {
    return NodeMatcher.isEmphasis(node)
  }

  protected renderInternal(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout {
    const children = node.child || []

    this.context.ctx.font = `italic ${this.context.styles.baseFontSize}px ${this.context.styles.fonts.italic}`

    let currentLayout = layout
    if (children.length > 0) {
      // 有子节点：递归渲染，子节点会更新 x 坐标
      for (const child of children) {
        currentLayout = this.context.renderNode(child, currentLayout, options)
      }
    } else {
      // 没有子节点：行内文本，支持换行与换行符
      const text = node.text || ''
      if (text) {
        const gap = this.context.styles.baseFontSize * (this.context.styles.lineGap ?? 0)
        const lineStartX = layout.lineStartX ?? layout.x
        const { x, y, additionalHeight } = this.context.wrapInlineText(
          text,
          layout.x,
          layout.y,
          lineStartX,
          layout.maxWidth,
          gap
        )
        currentLayout = { ...layout, x, y, lineStartX, additionalHeight }
      }
    }

    return currentLayout
  }
}

