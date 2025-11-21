// miniprogram/utils/markdown-renderer/renderers/text/TextRenderer.ts

import { BaseRenderer } from '../base/BaseRenderer'
import { TowxmlNode, Layout } from '../../types'
import { NodeMatcher } from '../../helpers/NodeMatcher'

export class TextRenderer extends BaseRenderer {
  static matches(node: TowxmlNode): boolean {
    return NodeMatcher.isText(node)
  }

  protected renderInternal(node: TowxmlNode, layout: Layout): Layout {
    const text = node.text || ''
    const gapPx = this.context.styles.baseFontSize * (this.context.styles.lineGap ?? 0)
    // inline 语境：在当前 x 开始绘制，并在超过可用宽度或遇到\n时换行
    const lineStartX = layout.lineStartX ?? layout.x
    const { x, y, additionalHeight } = this.context.wrapInlineText(
      text,
      layout.x,
      layout.y,
      lineStartX,
      layout.maxWidth,
      gapPx
    )
    return { ...layout, x, y, lineStartX, additionalHeight }
  }
}

