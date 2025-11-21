// miniprogram/utils/markdown-renderer/helpers/NodeMatcher.ts

import { TowxmlNode } from '../types'

/**
 * 精确匹配 class 字符串中是否包含指定的 class 名
 * 使用单词边界确保不会误匹配（如 "h2w__div2" 不会匹配 "h2w__div"）
 * @param className class 字符串（可能包含多个用空格分隔的 class）
 * @param targetClass 要匹配的目标 class 名
 * @returns 是否匹配
 */
export function hasClass(className: string, targetClass: string): boolean {
  if (!className || !targetClass) return false
  // 使用正则表达式匹配完整的 class 名（单词边界）
  const regex = new RegExp(`\\b${targetClass.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`)
  return regex.test(className)
}

export class NodeMatcher {
  // 支持的 HTML 标签列表
  private static readonly SUPPORTED_HTML_TAGS = [
    'div',
    'span',
    'section',
    'article',
    'aside',
    'header',
    'footer',
    'nav',
    'main',
    'figure',
    'figcaption',
    'details',
    'summary'
  ]

  /**
   * 获取支持的HTML标签列表
   */
  static getSupportedHtmlTags(): string[] {
    return [...NodeMatcher.SUPPORTED_HTML_TAGS]
  }

  /**
   * 判断是否是HTML标签节点
   */
  static isHtmlTag(node: TowxmlNode): boolean {
    const tag = node.tag || ''
    const cls = node.attr?.class || ''

    // 匹配标签名
    if (NodeMatcher.SUPPORTED_HTML_TAGS.includes(tag.toLowerCase())) {
      return true
    }

    // 匹配 class 属性（如 h2w__div、h2w__span 等）
    if (tag === 'view' || !tag) {
      for (const supportedTag of NodeMatcher.SUPPORTED_HTML_TAGS) {
        if (hasClass(cls, `h2w__${supportedTag}`)) {
          return true
        }
      }
    }

    return false
  }

  /**
   * 判断是否是引用节点
   */
  static isBlockquote(node: TowxmlNode): boolean {
    const tag = node.tag || ''
    const className = node.attr?.class || ''
    return tag === 'blockquote' || (tag === 'view' && (hasClass(className, 'h2w__blockquote') || hasClass(className, 'h2w__quote')))
  }

  /**
   * 判断是否是表格节点
   */
  static isTable(node: TowxmlNode): boolean {
    const tag = node.tag || ''
    const className = node.attr?.class || ''
    return tag === 'table' || (tag === 'view' && hasClass(className, 'h2w__table'))
  }

  /**
   * 判断是否是代码节点
   */
  static isCode(node: TowxmlNode): boolean {
    const tag = node.tag || ''
    const className = node.attr?.class || ''
    return tag === 'code' || 
           (tag === 'view' && hasClass(className, 'h2w__code'))
  }

  /**
   * 判断是否是 pre 节点
   */
  static isPre(node: TowxmlNode): boolean {
    const tag = node.tag || ''
    const className = node.attr?.class || ''
    return tag === 'pre' || (tag === 'view' && hasClass(className, 'h2w__pre'))
  }

  /**
   * 判断是否是粗体节点
   */
  static isStrong(node: TowxmlNode): boolean {
    const tag = node.tag || ''
    const className = node.attr?.class || ''
    return tag === 'strong' || tag === 'b' ||
           (tag === 'view' && (hasClass(className, 'h2w__strong') || hasClass(className, 'h2w__b')))
  }

  /**
   * 判断是否是斜体节点
   */
  static isEmphasis(node: TowxmlNode): boolean {
    const tag = node.tag || ''
    const className = node.attr?.class || ''
    return tag === 'em' || tag === 'i' ||
           (tag === 'view' && (hasClass(className, 'h2w__em') || hasClass(className, 'h2w__i')))
  }

  /**
   * 判断是否是标题节点
   */
  static isHeading(node: TowxmlNode): boolean {
    const tag = node.tag || ''
    if (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(tag)) return true
    const className = node.attr?.class || ''
    // towxml 有时用 view + h2w__h{n}
    return tag === 'view' && /\bh2w__h[1-6]\b/.test(className)
  }

  /**
   * 判断是否是纯文本节点
   */
  static isText(node: TowxmlNode): boolean {
    const text = node.text || ''
    const tag = node.tag || ''
    return Boolean(text && !tag)
  }

  /**
   * 检查节点是否有代码子节点
   */
  static hasCodeChild(node: TowxmlNode): boolean {
    const children = node.child || []
    return children.some(child => 
      NodeMatcher.isCode(child)
    )
  }

  /**
   * 判断是否是 pre -> code 嵌套结构
   */
  static isPreCode(node: TowxmlNode): boolean {
    // 复用 isPre 和 hasCodeChild 方法
    const hasCodeChild = NodeMatcher.hasCodeChild(node)
    return NodeMatcher.isPre(node) && hasCodeChild
  }

  /**
   * 判断是否是图片节点
   */
  static isImage(node: TowxmlNode): boolean {
    const tag = node.tag || ''
    const className = node.attr?.class || ''
    return tag === 'img' || tag === 'image' ||
           (tag === 'view' && hasClass(className, 'h2w__img'))
  }

  /**
   * 判断是否是换行符节点
   */
  static isLineBreak(node: TowxmlNode): boolean {
    const text = node.text || ''
    const tag = node.tag || ''
    const type = node.type || ''
    const attr = node.attr || {}
    const className = attr.class || ''

    return !tag && text === '\n' || (type==='tag' && tag === 'br') || (type==='tag' && tag === 'view' && hasClass(className, 'h2w__br'))
  }

  /**
   * 判断是否是列表项节点
   */
  static isListItem(node: TowxmlNode): boolean {
    const tag = node.tag || ''
    const className = node.attr?.class || ''
    return tag === 'li' || (tag === 'view' && hasClass(className, 'h2w__li'))
  }

  /**
   * 判断是否是列表节点（ul 或 ol）
   */
  static isList(node: TowxmlNode): boolean {
    const tag = node.tag || ''
    const className = node.attr?.class || ''
    return tag === 'ul' || tag === 'ol' || 
           (tag === 'view' && (hasClass(className, 'h2w__ul') || hasClass(className, 'h2w__ol')))
  }

  /**
   * 判断是否是段落节点
   */
  static isParagraph(node: TowxmlNode): boolean {
    const tag = node.tag || ''
    const className = node.attr?.class || ''
    return tag === 'p' || (tag === 'view' && hasClass(className, 'h2w__p'))
  }

  /**
   * 判断是否是水平分割线节点
   */
  static isHr(node: TowxmlNode): boolean {
    return node.tag === 'hr'
  }
}

