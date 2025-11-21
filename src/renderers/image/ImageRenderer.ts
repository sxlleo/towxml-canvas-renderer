
// miniprogram/utils/markdown-renderer/renderers/image/ImageRenderer.ts

/**
 * 图片渲染器
 * 
 * 负责渲染 Markdown 中的图片（![alt](src)）。
 * 支持图片尺寸自适应、占位符显示等功能。
 * 
 * 注意：图片加载是异步的，当前实现先绘制占位符，然后尝试异步加载图片。
 * 如果需要完整的异步支持，需要在渲染流程中处理图片预加载。
 */

import { BaseRenderer } from '../base/BaseRenderer'
import { TowxmlNode, Layout, RenderOptions } from '../../types'
import { NodeMatcher } from '../../helpers/NodeMatcher'

export class ImageRenderer extends BaseRenderer {
  static matches(node: TowxmlNode): boolean {
    return NodeMatcher.isImage(node)
  }

  protected renderInternal(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout {
    const src = node.attr?.src || ''
    const alt = node.attr?.alt || ''
    const width = node.attr?.width ? parseFloat(node.attr.width) : null
    const height = node.attr?.height ? parseFloat(node.attr.height) : null

    // 如果没有图片地址，跳过渲染
    if (!src) {
      return layout
    }

    // 计算图片显示尺寸
    const maxWidth = layout.maxWidth
    let displayWidth = width || maxWidth
    let displayHeight = height || null

    // 如果指定了宽度，确保不超过最大宽度
    if (displayWidth > maxWidth) {
      displayWidth = maxWidth
      // 如果同时指定了高度，按比例缩放
      if (height && width) {
        displayHeight = (height / width) * displayWidth
      }
    }

    // 图片间距
    
    // 先绘制占位符（确保布局正确）
    const imageHeight = displayHeight || (displayWidth * 9 / 16)
    this.drawPlaceholder(layout, displayWidth, imageHeight, alt)
    
    // 尝试异步加载图片（在微信小程序中）
    this.loadAndDrawImage(src, layout, displayWidth, displayHeight, maxWidth)

    const newY = layout.y + imageHeight

    // 块级元素：重置 x 坐标、lineStartX 和 maxWidth 到原始布局
    const lineStartX = layout.lineStartX ?? layout.x
    const currentLayout: Layout = {
      ...layout,
      x: lineStartX,
      y: newY,
      lineStartX: lineStartX,
      maxWidth: layout.maxWidth
    }
    this.debugRender(layout.x, layout.y, layout.maxWidth, newY - layout.y, this.context.styles.colors.debugBorder?.linebreak)

    return currentLayout
  }

  /**
   * 异步加载并绘制图片
   * 在微信小程序中，使用 wx.getImageInfo 获取图片信息，然后使用 drawImage 绘制
   */
  private loadAndDrawImage(
    src: string,
    layout: Layout,
    displayWidth: number,
    displayHeight: number | null,
    maxWidth: number
  ): void {
    // 检查是否在微信小程序环境中
    if (typeof wx !== 'undefined' && wx.getImageInfo) {
      wx.getImageInfo({
        src: src,
        success: (res: { width: number; height: number; path: string }) => {
          // 计算实际显示尺寸
          let finalWidth = displayWidth
          let finalHeight = displayHeight || (res.height / res.width) * displayWidth
          
          // 如果高度超过画布剩余空间，按比例缩放
          const maxHeight = this.context.canvasHeight - layout.y - 20 // 留一些边距
          if (finalHeight > maxHeight) {
            const scale = maxHeight / finalHeight
            finalWidth *= scale
            finalHeight *= scale
          }
          
          // 居中显示
          const x = layout.x + (maxWidth - finalWidth) / 2
          const y = layout.y
          
          // 绘制图片（覆盖占位符）
          try {
            this.context.ctx.drawImage(res.path, x, y, finalWidth, finalHeight)
          } catch (error) {
            console.warn('绘制图片失败:', error)
          }
        },
        fail: (err: any) => {
          console.warn('图片加载失败:', src, err)
          // 加载失败时，占位符已经绘制，不需要额外处理
        }
      })
    } else {
      // 非微信小程序环境，尝试使用 canvas.createImage
      try {
        const image = (this.context.ctx.canvas as any).createImage?.()
        if (image) {
          image.onload = () => {
            // 计算实际显示尺寸
            let finalWidth = displayWidth
            let finalHeight = displayHeight || (image.height / image.width) * displayWidth
            
            // 如果高度超过画布剩余空间，按比例缩放
            const maxHeight = this.context.canvasHeight - layout.y - 20
            if (finalHeight > maxHeight) {
              const scale = maxHeight / finalHeight
              finalWidth *= scale
              finalHeight *= scale
            }
            
            // 居中显示
            const x = layout.x + (maxWidth - finalWidth) / 2
            const y = layout.y
            
            // 绘制图片（覆盖占位符）
            try {
              this.context.ctx.drawImage(image, x, y, finalWidth, finalHeight)
            } catch (error) {
              console.warn('绘制图片失败:', error)
            }
          }
          
          image.onerror = () => {
            console.warn('图片加载失败:', src)
            // 占位符已经绘制，不需要额外处理
          }
          
          image.src = src
        }
      } catch (error) {
        console.warn('图片加载失败:', src, error)
        // 占位符已经绘制，不需要额外处理
      }
    }
  }

  /**
   * 绘制占位符（当图片加载失败或无法加载时）
   */
  private drawPlaceholder(layout: Layout, width: number, height: number, alt: string): void {
    const x = layout.x + (layout.maxWidth - width) / 2 // 居中
    const y = layout.y

    // 绘制占位符背景
    this.context.ctx.fillStyle = this.context.styles.colors.imagePlaceholderBg || '#f5f5f5'
    this.context.ctx.fillRect(x, y, width, height)

    // 绘制边框
    this.context.ctx.strokeStyle = this.context.styles.colors.imagePlaceholderBorder || '#cccccc'
    this.context.ctx.lineWidth = 1
    this.context.ctx.strokeRect(x, y, width, height)

    // 如果有 alt 文本，绘制在占位符中央
    if (alt) {
      this.context.ctx.fillStyle = this.context.styles.colors.imagePlaceholderText || '#999999'
      this.context.ctx.font = `normal ${this.context.styles.baseFontSize * 0.8}px ${this.context.styles.fonts.normal}`
      this.context.ctx.textAlign = 'center'
      this.context.ctx.textBaseline = 'middle'
      
      // 如果文本太长，进行换行处理
      const maxTextWidth = width - 20 // 左右留边距
      const words = alt.split('')
      let line = ''
      let lineY = y + height / 2 - (this.context.styles.baseFontSize * 0.8 * 0.5) // 初始位置
      const lineHeight = this.context.styles.baseFontSize * 0.8 * 1.2
      
      for (const char of words) {
        const testLine = line + char
        const metrics = this.context.ctx.measureText(testLine)
        if (metrics.width > maxTextWidth && line.length > 0) {
          this.context.ctx.fillText(line, x + width / 2, lineY)
          line = char
          lineY += lineHeight
        } else {
          line = testLine
        }
      }
      if (line.length > 0) {
        this.context.ctx.fillText(line, x + width / 2, lineY)
      }
      
      // 恢复文本对齐方式
      this.context.ctx.textAlign = 'left'
      this.context.ctx.textBaseline = 'alphabetic'
    }
  }
}

