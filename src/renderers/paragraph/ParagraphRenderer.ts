// miniprogram/utils/markdown-renderer/renderers/paragraph/ParagraphRenderer.ts

import { BaseRenderer } from '../base/BaseRenderer'
import { TowxmlNode, Layout, RenderOptions } from '../../types'
import { NodeMatcher } from '../../helpers/NodeMatcher'

export class ParagraphRenderer extends BaseRenderer {
  static matches(node: TowxmlNode): boolean {
    return NodeMatcher.isParagraph(node)
  }

  protected renderInternal(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout {
    const children = node.child || []
    let currentLayout = layout

    if (children.length > 0) {
      for (let i = 0; i < children.length; i++) {
        const child = children[i]
        // 查找下一个非 LineBreakRenderer 的节点
        const nextChild = this.context.findNextNonLineBreakNode(children, i + 1)
        const childOptions: RenderOptions = {
          ...options,
          nextSibling: nextChild
        }
        currentLayout = this.context.renderNode(child, currentLayout, childOptions)
      }
      
      // 添加文本高度
      currentLayout.y += (currentLayout.additionalHeight ?? 0)
      currentLayout.additionalHeight = 0


      // 段落额外间距：引用中不添加，避免影响 blockquote 左侧 bar 计算
      if (options?.nextSibling) {
        const spacing = options?.forcedChildrenSpacing ?? this.context.styles.baseFontSize * this.context.styles.spacing.paragraph
        // 段落尾部为视觉内容增加的额外间距
        currentLayout.y += spacing
      }

      // 重置 x 坐标、lineStartX 和 maxWidth 到原始布局
      const lineStartX = layout.lineStartX ?? layout.x
      currentLayout.x = lineStartX
      currentLayout.lineStartX = lineStartX
      currentLayout.maxWidth = layout.maxWidth
    }

    this.debugRender(layout.x, layout.y, layout.maxWidth, currentLayout.y - layout.y, this.context.styles.colors.debugBorder?.paragraph)

    return currentLayout
  }
}

