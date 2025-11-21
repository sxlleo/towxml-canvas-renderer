// miniprogram/utils/markdown-renderer/utils/TextUtils.ts

/**
 * 文本处理工具类
 * 
 * 提供文本换行、高度计算、文本提取等功能，用于 Markdown 渲染器。
 * 主要功能：
 * - 文本自动换行处理（支持显式换行符和宽度限制）
 * - 文本高度计算（用于布局计算）
 * - 行内文本换行（考虑行起点和游标位置）
 * - 节点文本内容提取（递归提取）
 * 
 * 性能优化：
 * - 行高计算使用缓存机制，避免重复测量
 * - 先测量后绘制，减少重复操作
 */

import { TowxmlNode } from '../types'
import { debugRender } from './Debugger'

/**
 * 文本度量信息接口
 * 对应 Canvas measureText 方法的返回值
 */
interface TextMetrics {
  /** 文本宽度（像素） */
  width: number
  /** 文本上升高度（基线以上的高度） */
  actualBoundingBoxAscent?: number
  /** 文本下降高度（基线以下的高度） */
  actualBoundingBoxDescent?: number
  /** 字体上升高度（基线以上的高度，字体度量） */
  fontBoundingBoxAscent?: number
  /** 字体下降高度（基线以下的高度，字体度量） */
  fontBoundingBoxDescent?: number
}

/**
 * Canvas 上下文接口
 * 封装 Canvas 2D 渲染上下文的方法和属性
 */
export interface CanvasContext {
  /** 测量文本宽度和高度信息 */
  measureText(text: string): TextMetrics
  /** 在指定位置绘制文本 */
  fillText(text: string, x: number, y: number): void
  /** 保存当前绘图状态（可选） */
  save?(): void
  /** 恢复之前保存的绘图状态（可选） */
  restore?(): void
  /** 描边颜色（用于调试绘制） */
  strokeStyle?: string
  /** 描边宽度（用于调试绘制） */
  lineWidth?: number
  /** 绘制矩形描边（用于调试绘制） */
  strokeRect?(x: number, y: number, w: number, h: number): void
  /** 调试开关：是否绘制行内文本的可视包围框 */
  __debugInlineTextBoxes?: boolean
  /** 允许动态属性（用于缓存等） */
  [key: string]: any
}

/**
 * 字体上升部分占字号的比例
 * 用于在无法获取 actualBoundingBoxAscent 时的回退计算
 */
const FONT_ASCENT_RATIO = 0.8

/**
 * 字体下降部分占字号的比例
 * 用于在无法获取 actualBoundingBoxDescent 时的回退计算
 */
const FONT_DESCENT_RATIO = 0.2

/**
 * 默认字体大小（像素）
 * 用于行高计算的回退值
 */
const DEFAULT_FONT_SIZE = 16

export class TextUtils {
  /**
   * 获取字体实际包围框
   * 
   * 通过测量中文字符获取字体的实际包围框（ascent + descent），
   * 
   * @param ctx - Canvas 渲染上下文
   * @param fallbackFontSize - 回退字体大小，当无法获取实际度量时使用（默认 16px）
   * @returns 实际包围框（ascent + descent）
   * 
   * @remarks
   * - 使用 '中' 字符测量，因为中文字符通常能准确反映字体的完整高度
   * - 优先使用 actualBoundingBoxAscent/Descent，其次使用 fontBoundingBoxAscent/Descent，最后使用经验比例估算
   */
  public static getActualBoundingBox(ctx: CanvasContext, text: string = '中'): { ascent: number, descent: number, width: number } {
    const m = ctx.measureText(text)
    return {
      width: m.width,
      ascent: m.actualBoundingBoxAscent ?? m.fontBoundingBoxAscent ?? 0,
      descent: m.actualBoundingBoxDescent ?? m.fontBoundingBoxDescent ?? 0
    }
  }

  /**
   * 计算文本行数（提取公共逻辑）
   * 
   * 根据最大宽度计算文本会被分成多少行。
   * 这是一个纯计算函数，不进行实际绘制。
   * 逻辑与 wrapText 保持一致（不考虑 \n）。
   * 
   * @param ctx - Canvas 渲染上下文（用于测量文本宽度）
   * @param text - 要计算的文本内容
   * @param maxWidth - 最大行宽（像素）
   * @returns 文本行数
   * 
   * @remarks
   * - 当文本宽度超过 maxWidth 时自动换行
   * - 空文本返回 0（与 wrapText 返回 y 的行为对应，但这里是行数）
   * - 逻辑与 wrapText 保持一致，确保计算结果与实际渲染一致
   */
  private static calculateLines(
    ctx: CanvasContext,
    text: string,
    maxWidth: number
  ): number {
    // 处理空文本情况（与 wrapText 保持一致）
    if (!text) return 0
    
    const chars = Array.from(text) // 使用 Array.from 正确处理 Unicode 字符（如 emoji）
    let buffer = '' // 当前行的文本缓冲
    let lines = 1 // 行数计数，从 1 开始（至少有一行）

    for (const ch of chars) {
      if (ch === '\n') {
        // 忽略显式换行符（与 wrapText 保持一致）
        continue
      }

      // 测试添加当前字符后的宽度（与 wrapText 保持一致）
      const testLine = buffer + ch
      const metrics = TextUtils.getActualBoundingBox(ctx, testLine)
      
      // 如果超过最大宽度且缓冲不为空，则换行（与 wrapText 保持一致）
      if (metrics.width > maxWidth && buffer.length > 0) {
        buffer = ch // 当前字符作为新行的开始
        lines++ // 增加行数（新增一行）
      } else {
        buffer = testLine // 继续累积到当前行
      }
    }

    // 返回行数（lines 已经包含了当前正在构建的行）
    return lines
  }

  /**
   * 文本换行处理（统一使用字体度量的自然行高推进 y）
   * 
   * 将文本按照最大宽度进行换行处理，并在 Canvas 上绘制。
   * 支持显式换行符（\n）和自动换行（宽度超限）。
   * 
   * @param ctx - Canvas 渲染上下文
   * @param text - 要绘制的文本内容
   * @param x - 文本起始 x 坐标（所有行都从该位置开始）
   * @param y - 文本起始 y 坐标（第一行的基线位置）
   * @param maxWidth - 最大行宽（像素），超过此宽度会自动换行
   * @param gap - 行间距（像素），额外的行间距，会在行高基础上增加
   * @returns 文本绘制完成后的 y 坐标（最后一行的基线位置 + 行高）
   * 
   * @remarks
   * - 所有行的文本都从相同的 x 坐标开始（左对齐）
   * - 使用字体的自然行高（ascent + descent）加上额外间距作为行高
   * - 空文本会直接返回起始 y 坐标
   */
  static wrapText(
    ctx: CanvasContext,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    gap: number
  ): number {
    console.log("wrapText", "text:", text, "x:", x, "y:", y, "maxWidth:", maxWidth, "gap:", gap)
    // 处理空文本情况
    if (!text) {
      return y
    }
    const chars = Array.from(text) // 正确处理 Unicode 字符
    const boundingBox: { ascent: number, descent: number } = TextUtils.getActualBoundingBox(ctx);
    const lineAdvance = boundingBox.ascent + boundingBox.descent + gap // 计算行高（字体行高 + 额外间距）

    let buffer = '' // 当前行的文本缓冲
    let currentY = y + boundingBox.ascent // 当前行的 y 坐标

    for (const ch of chars) {
      if (ch === '\n') {
        continue
      }

      // 测试添加当前字符后的宽度
      const testLine = buffer + ch
      const metrics = TextUtils.getActualBoundingBox(ctx, testLine)
      
      // 如果超过最大宽度且缓冲不为空，则换行
      if (metrics.width > maxWidth && buffer.length > 0) {
        ctx.fillText(buffer, x, currentY) // 绘制当前行
        buffer = ch // 当前字符作为新行的开始
        currentY += lineAdvance // 移动到下一行

        debugRender(ctx, x, currentY - lineAdvance - boundingBox.ascent, metrics.width, boundingBox.ascent + boundingBox.descent, ctx.__debugBorderColor)

      } else {
        buffer = testLine // 继续累积到当前行
      }
    }

    // 绘制最后一行（如果有剩余内容）
    if (buffer) {
      ctx.fillText(buffer, x, currentY)
      currentY += boundingBox.descent // 移动到下一行位置（用于返回正确的结束位置）
      debugRender(ctx, x, currentY - boundingBox.descent - boundingBox.ascent, 100, boundingBox.ascent + boundingBox.descent, ctx.__debugBorderColor)
    }

    return currentY
  }

  /**
   * 计算文本高度
   * 
   * 根据最大宽度计算文本需要的高度（不进行实际绘制）。
   * 用于布局计算，提前知道文本会占用多少垂直空间。
   * 
   * @param ctx - Canvas 渲染上下文（用于测量文本宽度）
   * @param text - 要计算的文本内容
   * @param maxWidth - 最大行宽（像素）
   * @param gap - 行间距（像素），默认 0
   * @returns 文本总高度（像素）
   * 
   * @remarks
   * - 这是一个纯计算函数，不进行实际绘制
   * - 结果 = 行数 × (字体行高 + 行间距)
   * - 空文本返回 0
   */
  static calculateTextHeight(
    ctx: CanvasContext,
    text: string,
    maxWidth: number,
    gap: number = 0
  ): number {
    if (!text) return 0
    
    // 计算行数
    const lines = TextUtils.calculateLines(ctx, text, maxWidth)
    const boundingBox: { ascent: number, descent: number } = TextUtils.getActualBoundingBox(ctx);
    // 单行高度（字体行高）
    const lineHeight = boundingBox.ascent + boundingBox.descent
    // 返回总高度：前 (lines - 1) 行包含行间距，最后一行不包含行间距
    return (lines - 1) * (lineHeight + gap) + lineHeight
  }

  /**
   * 行内文本换行：考虑当前行起点 lineStartX、当前游标 x，以及可用宽度 maxWidth
   * 
   * 与 wrapText 不同，此方法支持从任意 x 位置开始绘制（不一定是行首），
   * 适用于行内元素（如粗体、斜体、行内代码等）的渲染。
   * 
   * 换行规则：
   * 1. 遇到 '\n' 字符时强制换行
   * 2. 当 (当前游标 x - 行起点 x + 文本宽度) > maxWidth 时自动换行
   * 
   * @param ctx - Canvas 渲染上下文
   * @param text - 要绘制的文本内容
   * @param x - 当前游标的 x 坐标（文本开始绘制的 x 位置）
   * @param y - 当前游标的 y 坐标（文本开始绘制的 y 位置）
   * @param lineStartX - 当前行的起始 x 坐标（换行后回到此位置）
   * @param maxWidth - 最大行宽（像素）
   * @param gap - 行间距（像素），默认 0
   * @returns 绘制完成后的游标位置 { x, y }
   * 
   * @remarks
   * - 换行后，x 坐标会重置为 lineStartX，y 坐标会增加一行高度
   * - 支持调试模式：设置 ctx.__debugInlineTextBoxes = true 可绘制文本包围框
   * - 先测量后绘制，避免重复测量操作
   */
  static wrapInlineText(
    ctx: CanvasContext,
    text: string,
    x: number,
    y: number,
    lineStartX: number,
    maxWidth: number,
    gap: number = 0
  ): { x: number; y: number; additionalHeight?: number } {
    console.log("wrapInlineText", "text:", text, "x:", x, "y:", y, "lineStartX:", lineStartX, "maxWidth:", maxWidth, "gap:", gap)
    // 处理空文本情况
    if (!text) {
      return { x, y }
    }

    const chars = Array.from(text) // 正确处理 Unicode 字符
    let buffer = '' // 当前段的文本缓冲
    const boundingBox: { ascent: number, descent: number } = TextUtils.getActualBoundingBox(ctx);
    const lineAdvance = boundingBox.ascent + boundingBox.descent + gap // 计算行高
    let cursorX = x // 当前游标的 x 坐标
    let cursorY = y + boundingBox.ascent // 当前游标的 y 坐标

    /**
     * 刷新缓冲：将缓冲中的文本绘制到 Canvas
     * 
     * 内部流程：
     * 1. 测量文本宽度
     * 2. 绘制文本
     * 3. 可选：绘制调试包围框
     * 4. 更新游标 x 坐标
     */
    const flushBuffer = () => {
      if (!buffer) return
      
      // 先测量再绘制，避免重复测量
      const metrics = TextUtils.getActualBoundingBox(ctx, buffer)
      const textWidth = metrics.width
      // console.log("flushBuffer", buffer, cursorY)
      // 绘制文本
      ctx.fillText(buffer, cursorX, cursorY)
      
      // 调试：绘制文本的可视包围框（基于 ascent/descent）
      if (ctx.__debugInlineTextBoxes) {
        try {
          const ascent = metrics.ascent
          const descent = metrics.descent
          const boxTop = cursorY - ascent // 包围框顶部（基线 - 上升高度）
          const boxHeight = ascent + descent || 0
          
          debugRender(ctx, cursorX, boxTop, textWidth, boxHeight, ctx.__debugBorderColor)
        } catch (_) {
          // 调试绘制失败不影响主流程
        }
      }

      // 更新游标 x 坐标（移动到文本末尾）
      cursorX += textWidth
      buffer = ''
    }

    // 遍历每个字符
    for (const ch of chars) {
      if (ch === '\n') {
        // 遇到显式换行符：先刷新缓冲，然后换行
        // flushBuffer()
        // cursorY += lineAdvance // 移动到下一行
        // cursorX = lineStartX // x 坐标重置到行首
        continue
      }

      // 测试添加当前字符后的宽度
      const test = buffer + ch
      const {width: testWidth} = TextUtils.getActualBoundingBox(ctx, test)
      const usedWidthOnLine = cursorX - lineStartX // 当前行已使用的宽度
      const wouldExceed = usedWidthOnLine + testWidth > maxWidth // 是否会超过最大宽度

      if (wouldExceed) {
        // 输出已满部分并换行（flushBuffer 内部会检查 buffer 是否为空）
        flushBuffer()
        cursorY += lineAdvance // 移动到下一行
        cursorX = lineStartX // x 坐标重置到行首
        buffer = ch // 当前字符作为新行的开始
      } else {
        buffer = test // 继续累积到当前段
      }
    }

    // 绘制最后一段（如果有剩余内容）
    flushBuffer()

    return { x: cursorX, y: cursorY - boundingBox.ascent, additionalHeight: boundingBox.ascent + boundingBox.descent }
  }

  /**
   * 获取节点文本内容
   * 
   * 递归提取节点树中的所有文本内容，用于获取节点的纯文本表示。
   * 
   * @param node - Towxml 节点对象，可以是 null 或 undefined
   * @returns 节点的所有文本内容（拼接后的字符串）
   * 
   * @remarks
   * - 如果节点有 text 属性，直接返回
   * - 如果节点有子节点，递归提取所有子节点的文本并拼接
   * - 空节点或 null/undefined 返回空字符串
   * - 用于调试、日志输出等场景
   * 
   * @example
   * ```typescript
   * const node = {
   *   tag: 'p',
   *   child: [
   *     { text: 'Hello' },
   *     { tag: 'strong', child: [{ text: 'World' }] }
   *   ]
   * }
   * TextUtils.getNodeText(node) // 返回 'HelloWorld'
   * ```
   */
  static getNodeText(node: TowxmlNode | null | undefined): string {
    if (!node) return ''
    
    // 如果节点本身有文本，直接返回
    if (node.text) return node.text
    
    // 如果没有子节点，返回空字符串
    if (!node.child || node.child.length === 0) return ''

    // 递归提取所有子节点的文本并拼接
    let text = ''
    for (const child of node.child) {
      text += TextUtils.getNodeText(child)
    }
    return text
  }
}
