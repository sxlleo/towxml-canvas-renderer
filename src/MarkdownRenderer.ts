// miniprogram/utils/markdown-renderer/MarkdownRenderer.ts

import { RenderFactory } from './renderers/index'
import { RenderContext, RenderResult, TowxmlNode, Layout, RenderOptions, RenderStyles } from './types'
import { defaultStyles } from './config'
import { StateManager } from './utils/StateManager'
import { TextUtils } from './utils/TextUtils'
import { LineBreakRenderer } from './renderers/linebreak/LineBreakRenderer'

/**
 * Markdown 渲染器类
 * 将 towxml 解析后的节点树渲染到 Canvas
 */
export class MarkdownRenderer {
  private ctx: any // CanvasRenderingContext2D
  private styles: RenderStyles
  private canvasWidth: number
  private canvasHeight: number
  private currentY: number
  private stateManager: StateManager
  private context: RenderContext
  private factory: RenderFactory

  constructor(
    ctx: any, // CanvasRenderingContext2D
    canvasWidth: number,
    canvasHeight: number,
    styles?: Partial<RenderStyles>
  ) {
    this.ctx = ctx
    this.canvasWidth = canvasWidth
    this.canvasHeight = canvasHeight
    this.styles = { ...defaultStyles, ...styles }
    this.currentY = this.styles.padding
    this.stateManager = new StateManager(ctx)
    // 开启行内文本调试包围框，开关控制
    ;(this.ctx as any).__debugInlineTextBoxes = false

    // 创建渲染上下文
    this.context = {
      ctx: this.ctx,
      styles: this.styles,
      canvasWidth: this.canvasWidth,
      canvasHeight: this.canvasHeight,
      renderNode: this.renderNode.bind(this),
      saveState: () => this.stateManager.saveState(),
      restoreState: () => this.stateManager.restoreState(),
      wrapText: (text: string, x: number, y: number, maxWidth: number, lineHeight: number) => {
        return TextUtils.wrapText(this.ctx, text, x, y, maxWidth, lineHeight)
      },
      wrapInlineText: (
        text: string,
        x: number,
        y: number,
        lineStartX: number,
        maxWidth: number,
        gap: number
      ) => {
        return TextUtils.wrapInlineText(this.ctx, text, x, y, lineStartX, maxWidth, gap)
      },
      calculateTextHeight: (text: string, maxWidth: number, lineHeight: number) => {
        return TextUtils.calculateTextHeight(this.ctx, text, maxWidth, lineHeight)
      },
      getNodeText: (node: TowxmlNode) => {
        return TextUtils.getNodeText(node)
      },
      findNextNonLineBreakNode: (nodes: TowxmlNode[], startIndex: number) => {
        return this.findNextNonLineBreakNode(nodes, startIndex)
      }
    }

    this.factory = new RenderFactory(this.context)
  }

  /**
   * 渲染主入口
   */
  render(articleData: any): RenderResult {
    try {
      // 重置 currentY
      this.currentY = this.styles.padding

      // 设置背景
      this.ctx.fillStyle = this.styles.colors.background
      this.ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight)

      // 初始化默认样式
      this.ctx.fillStyle = this.styles.colors.text
      this.ctx.font = `normal ${this.styles.baseFontSize}px ${this.styles.fonts.normal}`

      // 获取节点数据
      const nodes = articleData.child || []
      if (nodes.length === 0) {
        return { height: this.currentY, success: true }
      }

      // 渲染所有节点
      const maxY = this.canvasHeight - this.styles.padding

      let currentLayout: Layout = {
        x: this.styles.padding,
        y: this.currentY,
        maxWidth: this.canvasWidth - this.styles.padding * 2,
        lineStartX: this.styles.padding
      }
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i]
        // 查找下一个非 LineBreakRenderer 的节点
        const nextNode = this.findNextNonLineBreakNode(nodes, i + 1)
        if (this.currentY >= maxY) break
        
        const options: RenderOptions = {
          nextSibling: nextNode
        }
        
        currentLayout = this.renderNode(node, currentLayout, options)
        this.currentY = currentLayout.y
      }

      return { height: this.currentY, success: true }
    } catch (error: any) {
      console.error('渲染失败:', error)
      return {
        height: this.currentY,
        success: false,
        error: error.message || '渲染失败'
      }
    }
  }

  /**
   * 渲染单个节点
   */
  private renderNode(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout {
    if (!node) return layout

    // 使用工厂获取渲染器
    const renderer = this.factory.getRenderer(node)
    if (renderer) {
      return renderer.render(node, layout, options)
    }

    // 默认处理（处理未知标签或容器标签）
    return this.renderDefault(node, layout, options)
  }

  /**
   * 渲染默认节点（用于未知标签或容器）
   */
  private renderDefault(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout {
    const children = node.child || []

    // 确保容器内保留当前行起点
    let currentLayout: Layout = { ...layout, lineStartX: layout.lineStartX ?? layout.x }
    if (children.length > 0) {
      // 递归渲染子节点：直接承接子节点返回的 x/y，保持行内换行后的光标位置
      for (let i = 0; i < children.length; i++) {
        const child = children[i]
        // 查找下一个非 LineBreakRenderer 的节点
        const nextChild = this.findNextNonLineBreakNode(children, i + 1)
        const childOptions: RenderOptions = {
          ...options,
          nextSibling: nextChild
        }
        const result = this.renderNode(child, currentLayout, childOptions)
        currentLayout = { ...result, lineStartX: result.lineStartX ?? currentLayout.lineStartX }
      }
    }

    return currentLayout
  }

  /**
   * 查找下一个非 LineBreakRenderer 的节点
   * @param nodes 节点数组
   * @param startIndex 开始查找的索引
   * @returns 下一个非换行符节点，如果不存在则返回 undefined
   */
  private findNextNonLineBreakNode(nodes: TowxmlNode[], startIndex: number): TowxmlNode | undefined {
    for (let i = startIndex; i < nodes.length; i++) {
      const node = nodes[i]
      // 如果不是换行符节点，返回它
      if (!LineBreakRenderer.matches(node)) {
        return node
      }
    }
    return undefined
  }
}

