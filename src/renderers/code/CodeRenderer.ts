// miniprogram/utils/markdown-renderer/renderers/code/CodeRenderer.ts

/**
 * 代码渲染器
 * 
 * 负责渲染 Markdown 中的行内代码（`code`）和代码块（```code```）。
 * 支持粗体行内代码（**`code`**）和自动换行。
 */

import { BaseRenderer } from '../base/BaseRenderer'
import { TowxmlNode, Layout, RenderOptions } from '../../types'
import { NodeMatcher } from '../../helpers/NodeMatcher'
import { CanvasUtils } from '../../utils/CanvasUtils'
import { TextUtils } from '../../utils/TextUtils'

export class CodeRenderer extends BaseRenderer {
  static matches(node: TowxmlNode): boolean {
    // 排除 pre -> code 结构，这种结构由 PreCodeRenderer 处理
    if (NodeMatcher.isPreCode(node)) {
      return false
    }
    return NodeMatcher.isCode(node)
  }

  protected renderInternal(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout {
    const codeText = this.context.getNodeText(node)
    const fontSize = this.context.styles.baseFontSize * 0.9
    const gapPx = this.context.styles.baseFontSize * (this.context.styles.lineGap ?? 0)
    
    // 判断是否是行内代码：
    // 1. 文本较短（小于100字符）
    // 2. 没有换行符
    // 3. 不是在独立行（通过检查 layout.x 是否大于初始 padding 来判断是否是行内上下文）
    const isInlineCode = codeText.length < 100 && 
                         !codeText.includes('\n') && 
                         layout.x > this.context.styles.padding
    
    if (isInlineCode) {
      // 行内代码：使用通用的行内代码渲染方法（非粗体）
      return this.renderInlineCode(codeText, layout, false)
    } else {
      // 代码块：全宽背景、多行
      const codeHeight = this.context.calculateTextHeight(codeText, layout.maxWidth, gapPx)

      // 绘制背景
      this.context.ctx.fillStyle = this.context.styles.colors.codeBackground
      this.context.ctx.fillRect(
        layout.x - 10,
        layout.y - this.context.styles.baseFontSize * 0.5,
        layout.maxWidth + 20,
        codeHeight + this.context.styles.baseFontSize
      )

      // 设置代码字体
      this.context.ctx.fillStyle = this.context.styles.colors.codeText
      this.context.ctx.font = `normal ${fontSize}px ${this.context.styles.fonts.code}`

      // 渲染代码文本
      const y = this.context.wrapText(codeText, layout.x, layout.y, layout.maxWidth, gapPx)
      const newY = y + fontSize * this.context.styles.spacing.code

      // 块级元素：重置 x 坐标、lineStartX 和 maxWidth 到原始布局
      const lineStartX = layout.lineStartX ?? layout.x
      return { ...layout, x: lineStartX, y: newY, lineStartX: lineStartX, maxWidth: layout.maxWidth }
    }
  }

  /**
   * 渲染行内代码（通用方法）
   * 
   * 渲染带有圆角背景的行内代码，支持自动换行、显式换行符和粗体选项。
   * 与普通文本保持一致的基线对齐。
   * 
   * @param codeText - 代码文本内容
   * @param layout - 布局信息（包含 x、y、maxWidth 等）
   * @param isBold - 是否使用粗体字体（默认 false）
   * @returns 渲染完成后的布局信息
   * 
   * @remarks
   * - y 坐标处理：layout.y 不是基线位置，需要加上 ascent 转换为基线
   * - 返回时：将基线位置转换回原格式（减去 ascent），与 wrapInlineText 保持一致
   * - 换行逻辑：考虑背景宽度（padding * 2），确保背景不会超出边界
   * - 行高计算：使用 ascent + descent + gap，与 TextUtils.wrapInlineText 保持一致
   * 
   * @example
   * ```typescript
   * // 普通行内代码
   * renderer.renderInlineCode('const x = 1', layout, false)
   * 
   * // 粗体行内代码
   * renderer.renderInlineCode('const x = 1', layout, true)
   * ```
   */
  renderInlineCode(codeText: string, layout: Layout, isBold: boolean = false): Layout {
    const fontSize = this.context.styles.baseFontSize * 0.9 // 代码字体稍小
    const padding = 6 // 背景内边距
    const margin = 4 // 背景左右外边距
    const borderRadius = 4 // 圆角半径
    const gapPx = this.context.styles.baseFontSize * (this.context.styles.lineGap ?? 0) // 行间距

    // 使用代码字体进行测量与绘制（根据 isBold 决定是否加粗）
    const fontWeight = isBold ? 'bold' : 'normal'
    this.context.ctx.font = `${fontWeight} ${fontSize}px ${this.context.styles.fonts.code}`

    // 获取字体的 boundingBox（ascent + descent）
    const boundingBox = TextUtils.getActualBoundingBox(this.context.ctx)
    const ascent = boundingBox.ascent
    const descent = boundingBox.descent
    const lineAdvance = ascent + descent + gapPx // 行高（字体行高 + 行间距）

    const lineStartX = layout.lineStartX ?? layout.x // 行起始 x 坐标
    const maxWidth = layout.maxWidth // 最大行宽
    // 跟踪当前行的起始 x 坐标（第一行使用 layout.x，换行后使用 lineStartX）
    let currentLineStartX = layout.x
    // 背景 x 坐标 = 当前行起始位置 + margin
    let bgX = currentLineStartX + margin
    // 文字坐标 = 背景起始位置 + padding
    let cursorX = bgX + padding
    // 将 layout.y 转换为基线位置（layout.y 不是基线，需要加上 ascent）
    // 这样 fillText 才能正确绘制文本
    let cursorY = layout.y + ascent

    /**
     * 刷新缓冲：绘制当前缓冲中的文本及其背景
     * 
     * @param buffer - 待绘制的文本内容
     */
    const flush = (buffer: string) => {
      if (!buffer) return
      
      // 测量文本宽度和高度
      const textMetrics = this.context.ctx.measureText(buffer)
      const textWidth = textMetrics.width
      const textH = ascent + descent // 文本实际高度
      
      // 计算背景尺寸和位置
      const bgW = textWidth + padding * 2 // 背景宽度 = 文本宽度 + 左右 padding
      const bgH = textH + padding * 2 // 背景高度 = 文本高度 + 上下 padding
      // 背景 y 坐标：基线向上 ascent 是文本顶部，再向上 padding 是背景顶部
      const bgY = cursorY - ascent - padding

      // 绘制圆角背景
      this.context.ctx.fillStyle = this.context.styles.colors.codeBackground
      CanvasUtils.drawRoundedRect(this.context.ctx, bgX, bgY, bgW, bgH, borderRadius)
      this.context.ctx.fill()

      // 绘制文本（文字坐标 = bgX + padding，即 cursorX）
      this.context.ctx.fillStyle = this.context.styles.colors.codeText
      this.context.ctx.fillText(buffer, cursorX, cursorY)

      // 更新游标 x 坐标（移动到背景右侧 + 右边 margin）
      cursorX = bgX + bgW + margin
    }

    // 逐字符处理，支持自动换行和显式换行符
    let buffer = ''
    for (const ch of Array.from(codeText)) {
      if (ch === '\n') {
        // 遇到显式换行符：先绘制当前缓冲，然后换行
        flush(buffer)
        buffer = ''
        cursorY += lineAdvance // 移动到下一行（使用正确的行高计算）
        currentLineStartX = lineStartX // 更新当前行的起始位置
        bgX = currentLineStartX + margin // 背景 x 坐标 = 行起始位置 + margin
        cursorX = bgX + padding // 文字坐标 = 背景起始位置 + padding
        continue
      }

      // 测试添加当前字符后的宽度
      const test = buffer + ch
      const textW = this.context.ctx.measureText(test).width
      const bgW = textW + padding * 2 // 背景宽度（不包括 margin）
      // 如果绘制这个文本，背景会从 currentLineStartX + margin 开始，结束位置是 currentLineStartX + margin + bgW
      // 总占用宽度包括：左边 margin + 背景宽度 + 右边 margin
      // maxWidth 是相对于 lineStartX 的宽度限制
      // 需要计算总占用结束位置相对于 lineStartX 的宽度
      const bgXForTest = currentLineStartX + margin // 测试用的背景起始位置（左边 margin）
      const bgEndX = bgXForTest + bgW // 背景结束位置
      const totalEndX = bgEndX + margin // 总占用结束位置（包括右边 margin）
      const usedWidth = totalEndX - lineStartX // 总占用结束位置相对于行起始的宽度
      const wouldExceed = usedWidth > maxWidth // 是否会超过最大宽度
      
      if (wouldExceed && buffer.length > 0) {
        // 超过最大宽度：先绘制已满部分，然后换行
        flush(buffer)
        buffer = ch // 当前字符作为新行的开始
        cursorY += lineAdvance // 移动到下一行（使用正确的行高计算）
        currentLineStartX = lineStartX // 更新当前行的起始位置
        bgX = currentLineStartX + margin // 背景 x 坐标 = 行起始位置 + margin
        cursorX = bgX + padding // 文字坐标 = 背景起始位置 + padding
      } else {
        // 未超过：继续累积到当前缓冲
        buffer = test
      }
    }

    // 绘制最后一段（如果有剩余内容）
    flush(buffer)

    // 返回时转换回原格式（减去 ascent），与 wrapInlineText 保持一致
    // 这样后续的渲染器可以正确使用返回的 y 坐标
    return {
      ...layout,
      x: cursorX,
      y: cursorY - ascent,
      lineStartX,
      additionalHeight: ascent + descent
    }
  }
}

