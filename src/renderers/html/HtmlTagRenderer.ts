// miniprogram/utils/markdown-renderer/renderers/html/HtmlTagRenderer.ts

import { BaseRenderer } from '../base/BaseRenderer'
import { TowxmlNode, Layout, RenderOptions } from '../../types'
import { CssStyleParser, ParsedCssStyle } from '../../utils/CssStyleParser'
import { NodeMatcher } from '../../helpers/NodeMatcher'

/**
 * HTML 标签渲染器
 * 用于渲染常见的 HTML 标签（如 div、span、section 等）
 */
export class HtmlTagRenderer extends BaseRenderer {
  // 行内标签列表（不换行）
  private static readonly INLINE_TAGS = [
    'span'
  ]

  /**
   * 判断标签是否为行内标签
   */
  private isInline(parsedStyle: ParsedCssStyle, tag: string):boolean {
    return this.isInlineByStyle(parsedStyle) && HtmlTagRenderer.INLINE_TAGS.includes(tag.toLowerCase())
  }

  /**
   * 根据 CSS 样式判断是否为行内标签
   * @param style CSS 样式对象
   * @returns 是否为行内标签
   */
  private isInlineByStyle(style: ParsedCssStyle): boolean {
    if (style.display) {
      const display = style.display.toLowerCase()
      return display.includes('inline')
    }

    return true
  }

  /**
   * 从节点中提取标签名（支持 class 属性匹配）
   */
  private getTagName(node: TowxmlNode): string {
    const tag = node.tag || ''
    const cls = node.attr?.class || ''
    const supportedTags = NodeMatcher.getSupportedHtmlTags()

    // 如果 tag 是原生 HTML 标签，直接返回
    if (supportedTags.includes(tag.toLowerCase())) {
      return tag.toLowerCase()
    }

    // 如果 tag 是 view 或空，尝试从 class 中提取
    if (tag === 'view' || !tag) {
      // 导入 hasClass 函数用于精确匹配
      const { hasClass } = require('../../helpers/NodeMatcher')
      for (const supportedTag of supportedTags) {
        if (hasClass(cls, `h2w__${supportedTag}`)) {
          return supportedTag
        }
      }
    }

    return tag.toLowerCase()
  }

  static matches(node: TowxmlNode): boolean {
    return NodeMatcher.isHtmlTag(node)
  }

  protected renderInternal(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout {
    const children = node.child || []
    const tagName = this.getTagName(node)
    const fontSize = this.context.styles.baseFontSize
    
    // 解析 CSS 样式
    const styleString = node.attr?.style || ''
    const parsedStyle = CssStyleParser.parse(styleString)
    
    // 根据 CSS display 属性或标签默认行为决定是否为行内元素
    // display: inline 或 inline-block 为行内，display: block 或未设置时根据标签类型判断
    let isInline = this.isInline(parsedStyle, tagName)
    
    // 保存应用样式前的 Canvas 状态（BaseRenderer 已经保存了，这里是为了确保样式应用后能正确恢复）
    // 应用样式到 Canvas 上下文
    CssStyleParser.applyToCanvas(this.context.ctx, parsedStyle, fontSize)
    
    // 计算 padding 和 margin 的影响
    const padding = parsedStyle.padding || { top: 0, right: 0, bottom: 0, left: 0 }
    const margin = parsedStyle.margin || { top: 0, right: 0, bottom: 0, left: 0 }
    
    // 获取行的起始 x 坐标（块级标签应该基于行起始位置）
    const lineStartX = layout.lineStartX ?? layout.x
    
    // 应用 margin-top（块级标签）
    let startY = layout.y
    if (!isInline && margin.top > 0) {
      startY += margin.top
    }

    // 对于块级标签，x 坐标应该基于 lineStartX；对于行内标签，基于当前 layout.x
    const baseX = isInline ? layout.x : lineStartX
    
    // 应用 margin-left（块级标签从行起始位置开始）
    const startX = baseX + (isInline ? 0 : margin.left)
    
    // 应用 padding-left
    let contentX = startX + padding.left
    const contentMaxWidth = layout.maxWidth - padding.left - padding.right - (isInline ? 0 : margin.left + margin.right)
    
    // 块级标签：如果当前不在行首，需要换行
    if (!isInline && Math.abs(layout.x - lineStartX) > 1) {
      // 不在行首，需要换行到新行（y 坐标已经在 startY 中处理了 margin-top）
      startY = layout.y + margin.top
    }
    
    // lineStartX 应该始终是容器的左边界（contentX），用于行内文本换行
    // 对于行内元素，继承父级的 lineStartX；对于块级元素，使用 contentX
    const finalLineStartX = isInline ? (layout.lineStartX ?? layout.x) : contentX
    
    // 创建当前布局（块级和行内标签都使用相同的逻辑）
    let currentLayout: Layout = {
      ...layout,
      x: contentX,
      y: startY + padding.top,
      maxWidth: contentMaxWidth,
      lineStartX: finalLineStartX
    }
    
    // 记录背景和边框的起始位置（用于后续绘制）
    const bgStartX = isInline ? startX : (lineStartX + margin.left)
    const bgStartY = startY
    
    // 记录渲染前的 y 坐标
    const renderStartY = currentLayout.y
    
    if (children.length > 0) {
      // 递归渲染子节点以支持行内元素
      for (let i = 0; i < children.length; i++) {
        const child = children[i]
        // 查找下一个非 LineBreakRenderer 的节点
        const nextChild = this.context.findNextNonLineBreakNode(children, i + 1)
        const childOptions: RenderOptions = {
          ...options,
          nextSibling: nextChild
        }
        const result = this.context.renderNode(child, currentLayout, childOptions)
        currentLayout = { ...result, lineStartX: result.lineStartX ?? currentLayout.lineStartX }
      }
      
      // 块级标签：添加文本高度和间距（类似 ParagraphRenderer）
      if (!isInline) {
        // 添加文本高度
        currentLayout.y += (currentLayout.additionalHeight ?? 0)
        
        // 块级标签：重置 x 坐标、lineStartX 和 maxWidth 到原始布局
        // 注意：x 坐标应该重置到行起始位置（不考虑 margin，因为 margin 是外部间距）
        const originalLineStartX = layout.lineStartX ?? layout.x
        currentLayout.x = originalLineStartX
        currentLayout.lineStartX = originalLineStartX
        currentLayout.maxWidth = layout.maxWidth
        currentLayout.additionalHeight = 0
        
        // 如果有下一个兄弟节点，添加间距
        if (options?.nextSibling) {
          // 块级标签尾部为视觉内容增加的额外间距
          currentLayout.y += fontSize * this.context.styles.spacing.paragraph
        }
      }
    }
    
    // 计算实际渲染的内容区域尺寸
    const contentHeight = currentLayout.y - renderStartY
    const contentWidth = isInline ? (currentLayout.x - contentX) : (contentMaxWidth + padding.left + padding.right)
    
    // 绘制背景颜色和边框（在内容之后）
    if (!isInline) {
      const bgX = bgStartX
      const bgY = bgStartY
      const bgW = contentWidth
      const bgH = contentHeight + padding.top + padding.bottom
      
      // 绘制背景颜色
      if (parsedStyle.backgroundColor && parsedStyle.backgroundColor !== 'transparent') {
        this.context.ctx.save()
        this.context.ctx.fillStyle = parsedStyle.backgroundColor
        this.context.ctx.fillRect(bgX, bgY, bgW, bgH)
        this.context.ctx.restore()
      }
      
      // 绘制边框
      if (parsedStyle.borderWidth && parsedStyle.borderWidth > 0 && parsedStyle.borderColor) {
        this.context.ctx.save()
        this.context.ctx.strokeStyle = parsedStyle.borderColor
        this.context.ctx.lineWidth = parsedStyle.borderWidth
        
        // 根据边框样式绘制
        if (parsedStyle.borderStyle === 'dashed') {
          this.context.ctx.setLineDash([5, 5])
        } else if (parsedStyle.borderStyle === 'dotted') {
          this.context.ctx.setLineDash([2, 2])
        } else {
          this.context.ctx.setLineDash([])
        }
        
        this.context.ctx.strokeRect(bgX, bgY, bgW, bgH)
        this.context.ctx.restore()
      }
    }
    
    // 应用 padding-bottom 和 margin-bottom
    if (!isInline) {
      currentLayout.y += padding.bottom + margin.bottom
    }

    // 调试：绘制 HTML 标签的边框
    this.debugRender(
      layout.x,
      layout.y,
      layout.maxWidth,
      currentLayout.y - layout.y,
      this.context.styles.colors.debugBorder?.htmlTag
    )

    return currentLayout
  }
}

