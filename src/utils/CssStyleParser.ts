// miniprogram/utils/markdown-renderer/utils/CssStyleParser.ts

/**
 * CSS 样式解析器
 * 用于解析 HTML 标签的 style 属性（内联样式）并应用到 Canvas 渲染
 */

/**
 * 解析后的 CSS 样式对象
 */
export interface ParsedCssStyle {
  /** 文本颜色 */
  color?: string
  /** 背景颜色 */
  backgroundColor?: string
  /** 字体大小（像素值） */
  fontSize?: number
  /** 字体粗细 */
  fontWeight?: string | number
  /** 字体样式（normal, italic, oblique） */
  fontStyle?: string
  /** 字体族 */
  fontFamily?: string
  /** 内边距（上、右、下、左） */
  padding?: { top: number; right: number; bottom: number; left: number }
  /** 外边距（上、右、下、左） */
  margin?: { top: number; right: number; bottom: number; left: number }
  /** 边框宽度 */
  borderWidth?: number
  /** 边框颜色 */
  borderColor?: string
  /** 边框样式（solid, dashed, dotted 等） */
  borderStyle?: string
  /** 宽度（像素值） */
  width?: number
  /** 高度（像素值） */
  height?: number
  /** 行高 */
  lineHeight?: number | string
  /** 文本装饰（underline, line-through 等） */
  textDecoration?: string
  /** 显示方式（block, inline, inline-block, none 等） */
  display?: string
}

/**
 * CSS 样式解析器类
 */
export class CssStyleParser {
  /**
   * 解析 CSS 样式字符串
   * 
   * @param styleString - CSS 样式字符串，如 "color: red; font-size: 16px; padding: 10px;"
   * @returns 解析后的样式对象
   * 
   * @example
   * ```typescript
   * const style = CssStyleParser.parse("color: #ff0000; font-size: 20px; padding: 10px 5px;")
   * // 返回: { color: '#ff0000', fontSize: 20, padding: { top: 10, right: 5, bottom: 10, left: 5 } }
   * ```
   */
  static parse(styleString: string): ParsedCssStyle {
    if (!styleString || typeof styleString !== 'string') {
      return {}
    }

    const result: ParsedCssStyle = {}
    
    // 移除注释和多余空白
    const cleaned = styleString.replace(/\/\*[\s\S]*?\*\//g, '').trim()
    
    // 分割样式声明
    const declarations = cleaned.split(';').filter(decl => decl.trim())
    
    for (const declaration of declarations) {
      const [property, value] = declaration.split(':').map(s => s.trim())
      if (!property || !value) continue
      
      const normalizedProperty = property.toLowerCase()
      const normalizedValue = value.toLowerCase().trim()
      
      switch (normalizedProperty) {
        case 'color':
          result.color = CssStyleParser.parseColor(value.trim())
          break
          
        case 'background-color':
        case 'background':
          result.backgroundColor = CssStyleParser.parseBackgroundColor(value.trim())
          break
          
        case 'font-size':
          result.fontSize = CssStyleParser.parseSize(value.trim())
          break
          
        case 'font-weight':
          result.fontWeight = CssStyleParser.parseFontWeight(normalizedValue)
          break
          
        case 'font-style':
          result.fontStyle = normalizedValue
          break
          
        case 'font-family':
          result.fontFamily = CssStyleParser.parseFontFamily(value.trim())
          break
          
        case 'padding':
          result.padding = CssStyleParser.parsePadding(value.trim())
          break
          
        case 'padding-top':
          if (!result.padding) result.padding = { top: 0, right: 0, bottom: 0, left: 0 }
          result.padding.top = CssStyleParser.parseSize(value.trim()) || 0
          break
          
        case 'padding-right':
          if (!result.padding) result.padding = { top: 0, right: 0, bottom: 0, left: 0 }
          result.padding.right = CssStyleParser.parseSize(value.trim()) || 0
          break
          
        case 'padding-bottom':
          if (!result.padding) result.padding = { top: 0, right: 0, bottom: 0, left: 0 }
          result.padding.bottom = CssStyleParser.parseSize(value.trim()) || 0
          break
          
        case 'padding-left':
          if (!result.padding) result.padding = { top: 0, right: 0, bottom: 0, left: 0 }
          result.padding.left = CssStyleParser.parseSize(value.trim()) || 0
          break
          
        case 'margin':
          result.margin = CssStyleParser.parsePadding(value.trim()) // margin 和 padding 解析方式相同
          break
          
        case 'margin-top':
          if (!result.margin) result.margin = { top: 0, right: 0, bottom: 0, left: 0 }
          result.margin.top = CssStyleParser.parseSize(value.trim()) || 0
          break
          
        case 'margin-right':
          if (!result.margin) result.margin = { top: 0, right: 0, bottom: 0, left: 0 }
          result.margin.right = CssStyleParser.parseSize(value.trim()) || 0
          break
          
        case 'margin-bottom':
          if (!result.margin) result.margin = { top: 0, right: 0, bottom: 0, left: 0 }
          result.margin.bottom = CssStyleParser.parseSize(value.trim()) || 0
          break
          
        case 'margin-left':
          if (!result.margin) result.margin = { top: 0, right: 0, bottom: 0, left: 0 }
          result.margin.left = CssStyleParser.parseSize(value.trim()) || 0
          break
          
        case 'border':
          const borderParts = CssStyleParser.parseBorder(value.trim())
          if (borderParts.width !== undefined) result.borderWidth = borderParts.width
          if (borderParts.style) result.borderStyle = borderParts.style
          if (borderParts.color) result.borderColor = borderParts.color
          break
          
        case 'border-width':
          result.borderWidth = CssStyleParser.parseSize(value.trim())
          break
          
        case 'border-color':
          result.borderColor = CssStyleParser.parseColor(value.trim())
          break
          
        case 'border-style':
          result.borderStyle = normalizedValue
          break
          
        case 'width':
          result.width = CssStyleParser.parseSize(value.trim())
          break
          
        case 'height':
          result.height = CssStyleParser.parseSize(value.trim())
          break
          
        case 'line-height':
          result.lineHeight = CssStyleParser.parseLineHeight(value.trim())
          break
          
        case 'text-decoration':
          result.textDecoration = normalizedValue
          break
          
        case 'display':
          result.display = normalizedValue
          break
      }
    }
    
    return result
  }

  /**
   * 解析颜色值
   * 支持格式：hex (#ff0000, #f00), rgb(r, g, b), rgba(r, g, b, a), 颜色名称
   */
  private static parseColor(value: string): string | undefined {
    value = value.trim()
    
    // Hex 颜色 (#ff0000, #f00)
    if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) {
      return value
    }
    
    // RGB/RGBA 颜色
    const rgbMatch = value.match(/^rgba?\(([^)]+)\)$/i)
    if (rgbMatch) {
      return value // 直接返回原始值，Canvas 支持
    }
    
    // 颜色名称映射（常见颜色）
    const colorMap: Record<string, string> = {
      'black': '#000000',
      'white': '#ffffff',
      'red': '#ff0000',
      'green': '#008000',
      'blue': '#0000ff',
      'yellow': '#ffff00',
      'cyan': '#00ffff',
      'magenta': '#ff00ff',
      'gray': '#808080',
      'grey': '#808080',
      'orange': '#ffa500',
      'purple': '#800080',
      'pink': '#ffc0cb',
      'brown': '#a52a2a',
      'transparent': 'transparent'
    }
    
    const lowerValue = value.toLowerCase()
    if (colorMap[lowerValue]) {
      return colorMap[lowerValue]
    }
    
    return value // 返回原始值，让 Canvas 尝试解析
  }

  /**
   * 解析背景颜色
   */
  private static parseBackgroundColor(value: string): string | undefined {
    // background 可能包含多个值（如 "url(...) no-repeat center"），只提取颜色部分
    const colorMatch = value.match(/(?:^|\s)(#[0-9a-f]{3,6}|rgb\([^)]+\)|rgba\([^)]+\)|[a-z]+)(?:\s|$)/i)
    if (colorMatch) {
      return this.parseColor(colorMatch[1])
    }
    return this.parseColor(value)
  }

  /**
   * 解析尺寸值（转换为像素值）
   * 支持格式：px, em, rem, %, pt
   */
  private static parseSize(value: string, baseFontSize: number = 16): number | undefined {
    value = value.trim()
    
    // 移除单位并提取数字
    const match = value.match(/^([\d.]+)(px|em|rem|pt|%)?$/i)
    if (!match) return undefined
    
    const num = parseFloat(match[1])
    const unit = (match[2] || 'px').toLowerCase()
    
    switch (unit) {
      case 'px':
        return num
      case 'em':
      case 'rem':
        return num * baseFontSize
      case 'pt':
        return num * (baseFontSize / 12) // 1pt ≈ 1/12em
      case '%':
        // 百分比需要上下文，这里返回 undefined，由调用者处理
        return undefined
      default:
        return num
    }
  }

  /**
   * 解析字体粗细
   */
  private static parseFontWeight(value: string): string | number | undefined {
    const weightMap: Record<string, string | number> = {
      'normal': 'normal',
      'bold': 'bold',
      'bolder': 'bolder',
      'lighter': 'lighter',
      '100': 100,
      '200': 200,
      '300': 300,
      '400': 'normal',
      '500': 500,
      '600': 600,
      '700': 'bold',
      '800': 800,
      '900': 900
    }
    
    if (weightMap[value]) {
      return weightMap[value]
    }
    
    const num = parseInt(value, 10)
    if (!isNaN(num) && num >= 100 && num <= 900) {
      return num
    }
    
    return undefined
  }

  /**
   * 解析字体族
   */
  private static parseFontFamily(value: string): string | undefined {
    // 移除引号
    value = value.replace(/^["']|["']$/g, '')
    // 取第一个字体（逗号分隔）
    const fonts = value.split(',').map(f => f.trim())
    return fonts[0] || undefined
  }

  /**
   * 解析 padding/margin 值
   * 支持格式：10px, 10px 5px, 10px 5px 15px, 10px 5px 15px 20px
   */
  private static parsePadding(value: string, baseFontSize: number = 16): { top: number; right: number; bottom: number; left: number } {
    const parts = value.trim().split(/\s+/)
    const values = parts.map(part => CssStyleParser.parseSize(part, baseFontSize) || 0)
    
    if (values.length === 1) {
      // 一个值：所有方向相同
      return { top: values[0], right: values[0], bottom: values[0], left: values[0] }
    } else if (values.length === 2) {
      // 两个值：上下、左右
      return { top: values[0], right: values[1], bottom: values[0], left: values[1] }
    } else if (values.length === 3) {
      // 三个值：上、左右、下
      return { top: values[0], right: values[1], bottom: values[2], left: values[1] }
    } else if (values.length >= 4) {
      // 四个值：上、右、下、左
      return { top: values[0], right: values[1], bottom: values[2], left: values[3] }
    }
    
    return { top: 0, right: 0, bottom: 0, left: 0 }
  }

  /**
   * 解析边框值
   */
  private static parseBorder(value: string): { width?: number; style?: string; color?: string } {
    const parts = value.trim().split(/\s+/)
    const result: { width?: number; style?: string; color?: string } = {}
    
    for (const part of parts) {
      // 检查是否是宽度（数字+单位）
      const sizeMatch = part.match(/^[\d.]+(px|em|rem|pt)$/i)
      if (sizeMatch && !result.width) {
        result.width = CssStyleParser.parseSize(part) || 0
        continue
      }
      
      // 检查是否是样式
      const styleKeywords = ['none', 'hidden', 'dotted', 'dashed', 'solid', 'double', 'groove', 'ridge', 'inset', 'outset']
      if (styleKeywords.includes(part.toLowerCase()) && !result.style) {
        result.style = part.toLowerCase()
        continue
      }
      
      // 否则当作颜色
      if (!result.color) {
        result.color = CssStyleParser.parseColor(part)
      }
    }
    
    return result
  }

  /**
   * 解析行高值
   */
  private static parseLineHeight(value: string): number | string | undefined {
    value = value.trim()
    
    // 无单位数字（相对值，如 1.5）
    if (/^[\d.]+$/.test(value)) {
      return parseFloat(value)
    }
    
    // 带单位的尺寸
    const size = CssStyleParser.parseSize(value)
    if (size !== undefined) {
      return size
    }
    
    // 关键字
    if (['normal', 'inherit'].includes(value.toLowerCase())) {
      return value
    }
    
    return undefined
  }

  /**
   * 应用样式到 Canvas 上下文
   * 
   * @param ctx - Canvas 渲染上下文
   * @param style - 解析后的样式对象
   * @param baseFontSize - 基础字体大小（用于相对单位转换）
   */
  static applyToCanvas(ctx: any, style: ParsedCssStyle, baseFontSize: number = 16): void {
    if (!ctx || !style) return
    
    // 应用文本颜色
    if (style.color) {
      ctx.fillStyle = style.color
    }
    
    // 应用字体样式
    const fontParts: string[] = []
    
    if (style.fontStyle) {
      fontParts.push(style.fontStyle)
    } else {
      fontParts.push('normal')
    }
    
    if (style.fontWeight) {
      fontParts.push(typeof style.fontWeight === 'number' ? style.fontWeight.toString() : style.fontWeight)
    } else {
      fontParts.push('normal')
    }
    
    const fontSize = style.fontSize || baseFontSize
    fontParts.push(`${fontSize}px`)
    
    if (style.fontFamily) {
      fontParts.push(style.fontFamily)
    } else if (ctx.font) {
      // 从现有字体中提取字体族
      const fontMatch = ctx.font.match(/\d+px\s+(.+)$/)
      if (fontMatch) {
        fontParts.push(fontMatch[1])
      }
    }
    
    ctx.font = fontParts.join(' ')
  }
}

