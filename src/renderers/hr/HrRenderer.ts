// miniprogram/utils/markdown-renderer/renderers/hr/HrRenderer.ts

import { BaseRenderer } from '../base/BaseRenderer'
import { TowxmlNode, Layout, RenderOptions } from '../../types'
import { NodeMatcher } from '../../helpers/NodeMatcher'

export class HrRenderer extends BaseRenderer {
  static matches(node: TowxmlNode): boolean {
    return NodeMatcher.isHr(node)
  }

  protected renderInternal(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout {
    this.context.ctx.strokeStyle = this.context.styles.colors.hr
    this.context.ctx.beginPath()
    this.context.ctx.moveTo(layout.x, layout.y)
    this.context.ctx.lineTo(layout.x + layout.maxWidth, layout.y)
    this.context.ctx.stroke()

    // 块级元素：重置 x 坐标、lineStartX 和 maxWidth 到原始布局
    const lineStartX = layout.lineStartX ?? layout.x
    const newY = layout.y + this.context.styles.baseFontSize * this.context.styles.lineHeight
    return { ...layout, x: lineStartX, y: newY, lineStartX: lineStartX, maxWidth: layout.maxWidth }
  }
}

