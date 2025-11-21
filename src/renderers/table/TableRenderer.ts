// miniprogram/utils/markdown-renderer/renderers/table/TableRenderer.ts

import { BaseRenderer } from '../base/BaseRenderer'
import { TowxmlNode, Layout, RenderOptions } from '../../types'
import { NodeMatcher, hasClass } from '../../helpers/NodeMatcher'

export class TableRenderer extends BaseRenderer {
  static matches(node: TowxmlNode): boolean {
    return NodeMatcher.isTable(node)
  }

  protected renderInternal(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout {
    const fontSize = this.context.styles.baseFontSize
    const gapPx = this.context.styles.baseFontSize * (this.context.styles.lineGap ?? 0)
    const cellPadding = 10
    let currentY = layout.y

    // 收集所有行
    const allRows = this.collectTableRows(node)
    
    if (allRows.length === 0) {
      console.warn('表格没有找到任何行')
      return layout
    }

    // 计算列数（取所有行中最大的列数）
    let maxColCount = 0
    for (const row of allRows) {
      const colCount = this.getTableColumnCount(row)
      maxColCount = Math.max(maxColCount, colCount)
    }
    
    if (maxColCount === 0) {
      console.warn('表格列数为0')
      return layout
    }

    const colWidth = (layout.maxWidth - (maxColCount - 1) * 1) / maxColCount
    let isFirstRow = true
    let isInThead = false

    // 遍历所有行并绘制
    for (let i = 0; i < allRows.length; i++) {
      const row = allRows[i]
      const cells = row.child || []
      let cellX = layout.x
      let cellIndex = 0

      // 检查是否在 thead 中
      if (i === 0) {
        const parent = this.findParentNode(node, row)
        isInThead = parent?.tag === 'thead'
      }

      // 先计算这一行的最大单元格高度
      let maxCellHeight = fontSize + cellPadding * 2
      for (const cell of cells) {
        const cellTag = cell.tag || ''
        const cellClassName = cell.attr?.class || ''
        if (cellTag === 'th' || cellTag === 'td' || 
            (cellTag === 'view' && (hasClass(cellClassName, 'h2w__th') || hasClass(cellClassName, 'h2w__td')))) {
          if (cellIndex >= maxColCount) break
          const cellText = this.context.getNodeText(cell)
          if (cellText.trim()) {
            const isHeader = cellTag === 'th' || isFirstRow || isInThead || 
                            (cellTag === 'view' && hasClass(cellClassName, 'h2w__th'))
            // 临时设置字体以计算文本高度
            this.context.ctx.font = isHeader
              ? `bold ${fontSize}px ${this.context.styles.fonts.bold}`
              : `normal ${fontSize}px ${this.context.styles.fonts.normal}`
            const textHeight = this.context.calculateTextHeight(cellText, colWidth - cellPadding * 2, gapPx)
            const cellHeight = textHeight + cellPadding * 2
            maxCellHeight = Math.max(maxCellHeight, cellHeight)
          }
          cellIndex++
        }
      }

      // 重置cellIndex
      cellIndex = 0
      const rowTopY = currentY
      const rowHeight = maxCellHeight

      // 绘制行背景（表头或 thead 中的行）
      if (isFirstRow || isInThead) {
        this.context.ctx.fillStyle = this.context.styles.colors.tableHeaderBg
        this.context.ctx.fillRect(
          layout.x,
          rowTopY,
          layout.maxWidth,
          rowHeight
        )
      }

      // 绘制单元格
      for (const cell of cells) {
        const cellTag = cell.tag || ''
        const cellClassName = cell.attr?.class || ''
        if (cellTag === 'th' || cellTag === 'td' || 
            (cellTag === 'view' && (hasClass(cellClassName, 'h2w__th') || hasClass(cellClassName, 'h2w__td')))) {
          if (cellIndex >= maxColCount) break

          const cellText = this.context.getNodeText(cell)
          const isHeader = cellTag === 'th' || isFirstRow || isInThead || 
                          (cellTag === 'view' && hasClass(cellClassName, 'h2w__th'))

          // 绘制边框
          this.context.ctx.strokeStyle = this.context.styles.colors.tableBorder
          this.context.ctx.strokeRect(
            cellX,
            rowTopY,
            colWidth,
            rowHeight
          )

          // 绘制文本（垂直居中）
          if (cellText.trim()) {
            this.context.ctx.fillStyle = isHeader ? this.context.styles.colors.tableHeaderText : this.context.styles.colors.tableCellText
            this.context.ctx.font = isHeader
              ? `bold ${fontSize}px ${this.context.styles.fonts.bold}`
              : `normal ${fontSize}px ${this.context.styles.fonts.normal}`

            // 计算文本高度和起始y坐标
            const textHeight = this.context.calculateTextHeight(cellText, colWidth - cellPadding * 2, gapPx)
            let textStartY: number = rowTopY + rowHeight / 2 - textHeight / 2

            this.context.wrapText(
              cellText,
              cellX + cellPadding,
              textStartY,
              colWidth - cellPadding * 2,
              gapPx
            )
          }

          cellX += colWidth + 1
          cellIndex++
        }
      }

      // 如果行中单元格不足，补齐空单元格
      while (cellIndex < maxColCount) {
        this.context.ctx.strokeStyle = this.context.styles.colors.tableBorder
        this.context.ctx.strokeRect(
          cellX,
          rowTopY,
          colWidth,
          rowHeight
        )
        cellX += colWidth + 1
        cellIndex++
      }

      // 根据实际行高更新currentY
      currentY += rowHeight
      isFirstRow = false
    }

    // 若同级存在下一个节点，则为表格在底部预留额外间距
    if (options?.nextSibling) {
      currentY += fontSize * this.context.styles.spacing.table
    }

    // 块级元素：重置 x 坐标、lineStartX 和 maxWidth 到原始布局
    const lineStartX = layout.lineStartX ?? layout.x
    return { ...layout, x: lineStartX, y: currentY, lineStartX: lineStartX, maxWidth: layout.maxWidth }
  }

  /**
   * 查找父节点（辅助方法）
   */
  private findParentNode(root: TowxmlNode, target: TowxmlNode): TowxmlNode | null {
    const findInChildren = (parent: TowxmlNode): TowxmlNode | null => {
      if (!parent.child) return null
      for (const child of parent.child) {
        if (child === target) return parent
        const found = findInChildren(child)
        if (found) return found
      }
      return null
    }
    return findInChildren(root)
  }

  /**
   * 收集表格行
   */
  private collectTableRows(tableNode: TowxmlNode): TowxmlNode[] {
    const allRows: TowxmlNode[] = []
    const children = tableNode.child || []

    for (const child of children) {
      const tag = child.tag || ''
      
      // 处理 thead、tbody、tfoot
      const childClassName = child.attr?.class || ''
      if (tag === 'thead' || tag === 'tbody' || tag === 'tfoot' || 
          (tag === 'view' && (hasClass(childClassName, 'h2w__thead') || 
                               hasClass(childClassName, 'h2w__tbody') || 
                               hasClass(childClassName, 'h2w__tfoot')))) {
        const trs = child.child || []
        for (const tr of trs) {
          const trTag = tr.tag || ''
          const trClassName = tr.attr?.class || ''
          if (trTag === 'tr' || 
              (trTag === 'view' && hasClass(trClassName, 'h2w__tr'))) {
            allRows.push(tr)
          }
        }
      } 
      // 处理直接的 tr 行
      else if (tag === 'tr' || (tag === 'view' && hasClass(childClassName, 'h2w__tr'))) {
        allRows.push(child)
      }
    }

    return allRows
  }

  /**
   * 获取表格列数
   */
  private getTableColumnCount(row: TowxmlNode): number {
    const cells = row.child || []
    let colCount = 0

    for (const cell of cells) {
      const cellTag = cell.tag || ''
      const cellClassName = cell.attr?.class || ''
      if (cellTag === 'th' || cellTag === 'td' ||
          (cellTag === 'view' && (hasClass(cellClassName, 'h2w__th') || 
                                   hasClass(cellClassName, 'h2w__td')))) {
        colCount++
      }
    }

    return colCount
  }
}

