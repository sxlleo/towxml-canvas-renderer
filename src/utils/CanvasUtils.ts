// miniprogram/utils/markdown-renderer/utils/CanvasUtils.ts

export class CanvasUtils {
  /**
   * 绘制圆角矩形路径
   */
  static drawRoundedRect(
    ctx: any,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number
  ): void {
    ctx.beginPath()
    // 从左上角开始（跳过左上角圆角）
    ctx.moveTo(x + radius, y)
    // 上边（到右上角）
    ctx.lineTo(x + width - radius, y)
    // 右上角圆角
    ctx.arcTo(x + width, y, x + width, y + radius, radius)
    // 右边（到右下角）
    ctx.lineTo(x + width, y + height - radius)
    // 右下角圆角
    ctx.arcTo(x + width, y + height, x + width - radius, y + height, radius)
    // 下边（到左下角）
    ctx.lineTo(x + radius, y + height)
    // 左下角圆角
    ctx.arcTo(x, y + height, x, y + height - radius, radius)
    // 左边（回到左上角）
    ctx.lineTo(x, y + radius)
    // 左上角圆角
    ctx.arcTo(x, y, x + radius, y, radius)
    ctx.closePath()
  }
}

