// miniprogram/utils/markdown-renderer/config.ts

import { RenderStyles } from './types'

// 默认样式配置
export const defaultStyles: RenderStyles = {
  padding: 40,
  baseFontSize: 28,
  lineHeight: 1.8,
  lineGap: 0.8,
  colors: {
    text: '#333333',
    background: '#ffffff',
    h1: '#1a1a1a',
    h2: '#2a2a2a',
    h3: '#3a3a3a',
    h4: '#4a4a4a',
    h5: '#4a4a4a',
    h6: '#4a4a4a',
    codeBackground: '#f5f5f5',
    codeText: '#333333',
    quoteBorder: '#cccccc',
    quoteText: '#666666',
    listBullet: '#bfbfbf',
    tableBorder: '#e0e0e0',
    tableHeaderBg: '#f5f5f5',
    tableHeaderText: '#333333',
    tableCellText: '#666666',
    hr: '#e0e0e0',
    imagePlaceholderBg: '#f5f5f5',
    imagePlaceholderBorder: '#cccccc',
    imagePlaceholderText: '#999999',
    // 调试边框颜色（不同渲染器使用不同颜色以便区分）
    debugBorder: {
      paragraph: '#00ff00',   // 段落：绿色
      heading: '#ff0000',      // 标题：红色
      blockquote: '#0000ff',   // 引用：蓝色
      linebreak: '#ff8800',    // 换行：橙色（醒目，与段落区分）
      inlineText: '#ff00ff',    // 行内文本：洋红色
      list: '#00ffff',         // 列表：青色（醒目，与蓝色区分）
      listItem: '#e71d36',      // 列表项：亮红色（更醒目）
      htmlTag: '#8800ff',        // HTML 标签：紫色（醒目，与其他颜色区分）
      preCodeBlock: '#ff0000'   // 代码块：红色
    }
  },
  fonts: {
    normal: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    bold: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    italic: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    code: '"Courier New", monospace'
  },
  spacing: {
    paragraph: 1.5,
    heading: 1,
    list: 0.8,
    code: 1,
    table: 1.5,
    blockquote: 1.5,
    image: 1.5
  }
}

