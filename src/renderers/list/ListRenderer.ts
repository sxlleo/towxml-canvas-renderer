// miniprogram/utils/markdown-renderer/renderers/list/ListRenderer.ts

import { BaseRenderer } from '../base/BaseRenderer'
import { TowxmlNode, Layout, RenderOptions } from '../../types'
import { NodeMatcher, hasClass } from '../../helpers/NodeMatcher'

export class ListRenderer extends BaseRenderer {
  static matches(node: TowxmlNode): boolean {
    return NodeMatcher.isList(node)
  }

  protected renderInternal(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout {
    const children = node.child || []
    let currentLayout = layout
    const tag = node.tag || ''
    const cls = node.attr?.class || ''
    const isOrderedList = tag === 'ol' || (tag === 'view' && hasClass(cls, 'h2w__ol'))
    
    // 检查是否是嵌套列表（通过检查 x 位置来判断）
    // 非嵌套列表：x == padding（列表的起始位置）
    // 嵌套列表：x > padding（已经在内部了，比如在列表项内部）
    const baseIndent = this.context.styles.padding
    const isNested = layout.x > baseIndent + 10 // 允许一点误差
    
    // 嵌套列表的缩进：如果已经在列表项内部（x > baseIndent），则从当前位置开始
    // 否则从 baseIndent 开始
    // 嵌套列表不需要额外缩进，因为已经在列表项的文本区域内了
    const listStartX = isNested ? layout.x : baseIndent

    if (children.length === 0) {
      // 空列表，只增加一点间距
      return { ...layout, y: layout.y + this.context.styles.baseFontSize * this.context.styles.lineHeight * 0.3 }
    }

    // 渲染所有子项（li）
    let itemIndex = 0
    for (let i = 0; i < children.length; i++) {
      const child = children[i]
      // 查找下一个非 LineBreakRenderer 的节点
      const nextChild = this.context.findNextNonLineBreakNode(children, i + 1)
      // li 项由 ListItemRenderer 处理；也可能存在换行等行内节点
      // 确保每个同级都从相同的 x 位置开始
      const childClassName = child.attr?.class || ''
      const isLi = (child.tag || '') === 'li' || ((child.tag || '') === 'view' && hasClass(childClassName, 'h2w__li'))
      if (isLi) {
        itemIndex += 1
      }
      const childOptions: RenderOptions = {
        ...options,
        nextSibling: nextChild,
        listType: isOrderedList ? 'ol' : 'ul',
        listIndex: isLi ? itemIndex : undefined
      }
      currentLayout = this.context.renderNode(child, {
        ...currentLayout,
        x: listStartX,
        maxWidth: layout.maxWidth - (listStartX - layout.x)
      }, childOptions)
    }
    
    // 列表底部间距
    // 嵌套列表不添加底部间距，因为它是列表项的一部分，间距由列表项统一处理
    if (!isNested && options?.nextSibling) {
      currentLayout.y += this.context.styles.baseFontSize * this.context.styles.lineHeight * this.context.styles.spacing.list
    }

    // 块级元素：重置 x 坐标、lineStartX 和 maxWidth 到原始布局
    const lineStartX = layout.lineStartX ?? layout.x
    currentLayout.x = lineStartX
    currentLayout.lineStartX = lineStartX
    currentLayout.maxWidth = layout.maxWidth

    this.debugRender(layout.x, layout.y, layout.maxWidth, currentLayout.y - layout.y, this.context.styles.colors.debugBorder?.list)

    return currentLayout
  }
}

