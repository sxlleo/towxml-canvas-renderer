import { BaseRenderer } from '../base/BaseRenderer'
import { TowxmlNode, Layout, RenderOptions } from '../../types'
import { TextUtils } from '../../utils/TextUtils'
import { NodeMatcher, hasClass } from '../../helpers/NodeMatcher'

export class ListItemRenderer extends BaseRenderer {
  static matches(node: TowxmlNode): boolean {
    return NodeMatcher.isListItem(node)
  }

  protected renderInternal(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout {
    const children = node.child || []
    
    // 绘制符号或编号，并获取文本起始位置
    const textStartX = options?.listType === 'ol' && typeof options?.listIndex === 'number'
      ? this.renderOlBullet(layout, options.listIndex)
      : this.renderUlBullet(layout)
    
    const textMaxWidth = layout.maxWidth - (textStartX - layout.x)
    const textStartY = layout.y

    // 保存当前布局状态，用于多行文本对齐
    let currentLayout: Layout = {
      x: textStartX,
      y: textStartY,
      maxWidth: textMaxWidth,
      lineStartX: textStartX
    }

    // 列表项间距（像素值）
    const listItemSpacingPx = this.context.styles.baseFontSize * this.context.styles.spacing.list

    // 处理子节点
    if (children.length > 0) {
      // 递归渲染子节点（支持段落、行内元素等）
      for (let i = 0; i < children.length; i++) {
        const child = children[i]
        // 查找下一个非 LineBreakRenderer 的节点
        const nextChild = this.context.findNextNonLineBreakNode(children, i + 1)
        
        // 检测是否是嵌套列表（ul 或 ol）
        const childTag = child.tag || ''
        const childClass = child.attr?.class || ''
        const isNestedList = childTag === 'ul' || childTag === 'ol' || 
                            (childTag === 'view' && (hasClass(childClass, 'h2w__ul') || hasClass(childClass, 'h2w__ol')))
        
        // 嵌套列表是块级元素，需要从新行开始
        // 如果当前不在行首（x != textStartX），说明前面有行内内容，需要换行
        let nestedListY = currentLayout.y
        if (isNestedList) {
          // 使用固定的行间距（像素值）
          const fixedSpacing = this.context.styles.baseFontSize * this.context.styles.spacing.list

          // 如果当前不在行首，说明前面有行内内容，需要换行
          if (Math.abs(currentLayout.x - textStartX) > 1) {
            // 前面有行内内容，需要换行并添加固定间距
            nestedListY = currentLayout.y + fixedSpacing
          } else {
            nestedListY = currentLayout.y
          }
        }
        
        // 如果是嵌套列表，从 textStartX 位置开始渲染，确保正确的缩进
        const childLayout = isNestedList 
          ? { 
              ...currentLayout, 
              x: textStartX, 
              y: nestedListY,
              maxWidth: layout.maxWidth - (textStartX - layout.x),
              lineStartX: textStartX
            }
          : currentLayout
        
        const childOptions: RenderOptions = {
          ...options,
          forcedChildrenSpacing: listItemSpacingPx * 0.8,
          nextSibling: nextChild
        }
        
        const result = this.context.renderNode(child, childLayout, childOptions)
        
        // 检查是否是行内元素（通过检查 x 是否更新来判断）
        // 如果 x 坐标被更新了，说明是行内元素，应该保持更新后的 x
        // 如果 x 坐标没变或 y 坐标变化较大，说明是块级元素，应该重置 x
        const isInlineElement = result.x !== childLayout.x && result.y === childLayout.y
        
        if (isInlineElement) {
          // 行内元素：保持更新后的 x 坐标，继续在同一行
          currentLayout = {
            ...currentLayout,
            x: result.x,
            y: result.y,
            additionalHeight: result.additionalHeight
          }
        } else {
          // 块级元素或换行：
          // - 若是行内换行，result.x 会处于新行已输出文本的末尾，应沿用以避免覆盖
          // - 若是块级元素，一般返回的 x 会等于起始位或不大于起始位
          // - 嵌套列表应该保持其返回的 x 位置
          const nextX = result.x && result.x > textStartX ? result.x : textStartX
          currentLayout = {
            ...currentLayout,
            y: result.y,
            x: nextX,
            lineStartX: textStartX,
            additionalHeight: result.additionalHeight
          }
        }
      }
    } 

    // 添加文本高度
    currentLayout.y += (currentLayout.additionalHeight ?? 0)
    currentLayout.additionalHeight = 0
    
    // 若同级存在下一个节点，则为列表项在底部预留额外间距
    if(options?.nextSibling) {
      currentLayout.y += this.context.styles.baseFontSize * this.context.styles.spacing.list
    }

    this.debugRender(layout.x, layout.y, layout.maxWidth, currentLayout.y - layout.y, this.context.styles.colors.debugBorder?.listItem)

    return currentLayout
  }


  /**
   * 渲染有序列表的编号
   * @param layout 布局信息
   * @param listIndex 列表项序号（从 1 开始）
   * @returns 文本起始 x 坐标
   */
  private renderOlBullet(layout: Layout, listIndex: number): number {
    const fontSize = this.context.styles.baseFontSize
    const bulletTextGap = Math.max(12, Math.round(fontSize * 0.75))
    const bulletX = layout.x + 12
    
    // 计算编号文本
    const numberText = `${listIndex}.`
    
    // 设置字体以测量编号宽度
    this.context.ctx.font = `normal ${fontSize}px ${this.context.styles.fonts.normal}`
    const numberWidth = this.context.ctx.measureText(numberText).width
    
    // 获取字体的 boundingBox（ascent + descent）
    const boundingBox = TextUtils.getActualBoundingBox(this.context.ctx)
    const ascent = boundingBox.ascent
    
    // layout.y 不是基线位置，需要转换为基线位置
    // 文本第一行的基线位置
    const baselineY = layout.y + ascent
    
    // 绘制编号（使用基线位置）
    this.context.ctx.fillStyle = this.context.styles.colors.text
    this.context.ctx.fillText(numberText, bulletX, baselineY)
    this.context.ctx.fillStyle = this.context.styles.colors.text
    
    // 返回文本起始位置
    return bulletX + numberWidth + bulletTextGap
  }

  /**
   * 渲染无序列表的圆点
   * @param layout 布局信息
   * @returns 文本起始 x 坐标
   */
  private renderUlBullet(layout: Layout): number {
    const fontSize = this.context.styles.baseFontSize
    const bulletRadius = 3.5
    const bulletTextGap = Math.max(12, Math.round(fontSize * 0.75))
    const bulletX = layout.x + 12
    
    // 获取字体的 boundingBox（ascent + descent）
    this.context.ctx.font = `normal ${fontSize}px ${this.context.styles.fonts.normal}`
    const boundingBox = TextUtils.getActualBoundingBox(this.context.ctx)
    const ascent = boundingBox.ascent
    const descent = boundingBox.descent
    
    // layout.y 不是基线位置，需要转换为基线位置
    const baselineY = layout.y + ascent
    
    // 圆点位置：与文本第一行的视觉中心对齐
    // 视觉中心 = 基线位置 - ascent + (ascent + descent) / 2
    // 简化后 = baselineY + (descent - ascent) / 2
    const bulletY = baselineY + (descent - ascent) / 2
    
    // 绘制圆点
    this.context.ctx.fillStyle = this.context.styles.colors.listBullet
    this.context.ctx.beginPath()
    this.context.ctx.arc(bulletX, bulletY, bulletRadius, 0, Math.PI * 2)
    this.context.ctx.fill()
    this.context.ctx.fillStyle = this.context.styles.colors.text
    
    // 返回文本起始位置
    return bulletX + bulletRadius + bulletTextGap
  }
}
