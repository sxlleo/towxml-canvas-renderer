// miniprogram/utils/markdown-renderer/renderers/strong/StrongRenderer.ts

/**
 * 粗体渲染器
 * 
 * 负责渲染 Markdown 中的粗体文本（**text**）和粗体行内代码（**`code`**）。
 * 支持行内换行和自动换行，与普通文本保持一致的基线对齐。
 */

import { BaseRenderer } from '../base/BaseRenderer'
import { TowxmlNode, Layout, RenderOptions } from '../../types'
import { NodeMatcher } from '../../helpers/NodeMatcher'
import { CodeRenderer } from '../code/CodeRenderer'

export class StrongRenderer extends BaseRenderer {
  /**
   * 判断节点是否匹配粗体渲染器
   * 
   * @param node - Towxml 节点对象
   * @returns 如果是粗体节点则返回 true，否则返回 false
   * 
   * @remarks
   * - 使用 NodeMatcher.isStrong 进行实际匹配判断
   */
  static matches(node: TowxmlNode): boolean {
    // 互斥：避免在引用容器上误命中粗体
    return NodeMatcher.isStrong(node)
  }

  /**
   * 渲染粗体节点
   * 
   * 根据节点内容选择不同的渲染策略：
   * - 如果包含 code 子节点（**`code`**），使用粗体行内代码渲染
   * - 否则使用普通粗体文本渲染
   * 
   * @param node - 粗体节点对象
   * @param layout - 布局信息（包含 x、y、maxWidth 等）
   * @returns 渲染完成后的布局信息
   */
  protected renderInternal(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout {
    // 检测是否是 strong 包裹 code 的情况（**`code`**）
    if (NodeMatcher.hasCodeChild(node)) {
      // 特殊处理：strong + code = 粗体行内代码
      return this.renderStrongInlineCode(node, layout)
    }
    
    // 普通粗体处理
    return this.renderInlineElement(node, layout, `bold ${this.context.styles.baseFontSize}px ${this.context.styles.fonts.bold}`, options)
  }

  /**
   * 渲染粗体行内代码（**`code`**）
   * 
   * 调用 CodeRenderer 的 renderInlineCode 方法，传入 isBold=true 参数。
   * 这样可以复用 CodeRenderer 的行内代码渲染逻辑，避免代码重复。
   * 
   * @param node - 粗体行内代码节点对象
   * @param layout - 布局信息（包含 x、y、maxWidth 等）
   * @returns 渲染完成后的布局信息
   * 
   * @remarks
   * - 通过创建 CodeRenderer 实例来调用其 renderInlineCode 方法
   * - 传入 isBold=true 以使用粗体字体
   * - 所有渲染逻辑（换行、基线对齐等）都由 CodeRenderer 统一处理
   * 
   * @example
   * ```markdown
   * **`const code = "example"`**
   * ```
   */
  private renderStrongInlineCode(node: TowxmlNode, layout: Layout): Layout {
    const codeText = this.context.getNodeText(node)
    // 创建 CodeRenderer 实例并调用其 renderInlineCode 方法
    const codeRenderer = new CodeRenderer(this.context)
    return codeRenderer.renderInlineCode(codeText, layout, true)
  }

  /**
   * 渲染行内元素（普通粗体、斜体等）
   * 
   * 处理不包含 code 子节点的粗体文本，支持递归渲染子节点和行内文本换行。
   * 
   * @param node - 粗体节点对象
   * @param layout - 布局信息（包含 x、y、maxWidth 等）
   * @param font - 字体样式字符串（如 "bold 16px Arial"）
   * @returns 渲染完成后的布局信息
   * 
   * @remarks
   * - 关键：行内元素需要直接绘制文本并更新 x 坐标，不能使用 wrapText
   * - 有子节点时：递归渲染子节点，子节点会更新 x 坐标（支持嵌套的行内元素）
   * - 无子节点时：使用 wrapInlineText 处理纯文本，支持自动换行和显式换行符
   * - 与 wrapText 的区别：wrapText 用于块级元素，会重置 x 坐标；wrapInlineText 用于行内元素，保持 x 坐标连续
   * 
   * @example
   * ```markdown
   * **普通粗体文本**
   * **粗体**中包含*斜体*
   * ```
   */
  private renderInlineElement(node: TowxmlNode, layout: Layout, font: string, options?: RenderOptions): Layout {
    const children = node.child || []

    // 设置字体样式
    this.context.ctx.font = font

    let currentLayout = layout
    if (children.length > 0) {
      // 有子节点：递归渲染，子节点会更新 x 坐标
      // 支持嵌套的行内元素，如 **粗体**中包含*斜体*
      for (const child of children) {
        currentLayout = this.context.renderNode(child, currentLayout, options)
      }
    } else {
      // 没有子节点：行内文本，支持换行与换行符
      const text = node.text || ''
      if (text) {
        // 计算行间距（gap）
        const lineHeight = this.context.styles.baseFontSize * (this.context.styles.lineGap ?? 0)
        const lineStartX = layout.lineStartX ?? layout.x
        
        // 使用 wrapInlineText 处理文本换行
        // wrapInlineText 会处理自动换行和显式换行符，并返回最终的游标位置
        const { x, y, additionalHeight } = this.context.wrapInlineText(
          text,
          layout.x,
          layout.y,
          lineStartX,
          layout.maxWidth,
          lineHeight
        )

        // 更新布局信息
        currentLayout = { ...layout, x, y, lineStartX, additionalHeight }
      }
    }

    return currentLayout
  }
}

