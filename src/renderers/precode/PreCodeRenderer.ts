// miniprogram/utils/markdown-renderer/renderers/precode/PreCodeRenderer.ts

/**
 * PreCode 渲染器
 * 
 * 专门负责渲染 Markdown 中的代码块结构（pre -> code）。
 * 这种结构通常用于多行代码块，需要全宽背景和特殊的格式化。
 */

import { BaseRenderer } from '../base/BaseRenderer'
import { TowxmlNode, Layout, RenderOptions } from '../../types'
import { NodeMatcher, hasClass } from '../../helpers/NodeMatcher'

export class PreCodeRenderer extends BaseRenderer {
  static matches(node: TowxmlNode): boolean {
    return NodeMatcher.isPreCode(node)
  }

  protected renderInternal(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout {
    // 从 pre -> code 结构中提取代码文本
    const codeText = this.extractCodeText(node)
    const fontSize = this.context.styles.baseFontSize * 0.9
    const gapPx = this.context.styles.baseFontSize * (this.context.styles.lineGap ?? 0)
    
    // 代码块内边距
    const padding = 12 // 上下左右内边距（像素）
    
    // 设置代码字体（在计算高度之前，确保使用正确的字体进行测量）
    this.context.ctx.font = `normal ${fontSize}px ${this.context.styles.fonts.code}`
    
    // 计算文本可用宽度（减去左右内边距）
    const textMaxWidth = layout.maxWidth - padding * 2
    
    // 代码块：全宽背景、多行（使用代码字体计算高度，考虑内边距）
    const codeHeight = this.context.calculateTextHeight(codeText, textMaxWidth, gapPx)
    
    // 背景总高度 = 文本高度 + 上下内边距
    const bgHeight = codeHeight + padding * 2

    // 保存状态（绘制背景前保存，避免影响后续文本渲染）
    this.context.saveState()
    
    // 绘制背景（基于 layout.y 开始绘制，包含内边距）
    this.context.ctx.fillStyle = this.context.styles.colors.codeBackground
    this.context.ctx.fillRect(
      layout.x - 10,
      layout.y,
      layout.maxWidth + 20,
      bgHeight
    )
    
    // 恢复状态（恢复后需要重新设置字体和颜色）
    this.context.restoreState()
    
    // 设置代码字体和颜色（恢复状态后需要重新设置）
    this.context.ctx.fillStyle = this.context.styles.colors.codeText
    this.context.ctx.font = `normal ${fontSize}px ${this.context.styles.fonts.code}`

    // 渲染代码文本（文本起始位置加上内边距）
    const textX = layout.x + padding
    const textY = layout.y + padding
    this.context.wrapText(codeText, textX, textY, textMaxWidth, gapPx)

    // 如果没有下一个非换行的同级子节点，则不添加spacing
    const spacing = (options?.forcedChildrenSpacing ?? fontSize * this.context.styles.spacing.code)
    let newY = layout.y + bgHeight

    if(options?.nextSibling) newY += spacing

    // 块级元素：重置 x 坐标、lineStartX 和 maxWidth 到原始布局
    const lineStartX = layout.lineStartX ?? layout.x
    const currentLayout: Layout = {
      ...layout,
      x: lineStartX,
      y: newY,
      lineStartX: lineStartX,
      maxWidth: layout.maxWidth
    }

    this.debugRender(layout.x, layout.y, layout.maxWidth, newY - layout.y, this.context.styles.colors.debugBorder?.preCodeBlock)
    return currentLayout
  }

  /**
   * 从 pre -> code 结构中提取代码文本
   * 递归提取所有 code 子节点中的文本内容
   */
  private extractCodeText(node: TowxmlNode): string {
    const children = node.child || []
    const codeNodes = children.filter(child => {
      const childTag = child.tag || ''
      const childClass = child.attr?.class || ''
      return childTag === 'code' || 
             (childTag === 'view' && hasClass(childClass, 'h2w__code'))
    })

    if (codeNodes.length === 0) {
      // 如果没有 code 子节点，直接提取当前节点的文本（递归提取所有子节点文本）
      return this.context.getNodeText(node)
    }

    // 提取所有 code 节点的文本并合并
    // getNodeText 会递归提取每个 code 节点及其所有子节点的文本
    return codeNodes.map(codeNode => this.context.getNodeText(codeNode)).join('')
  }
}

