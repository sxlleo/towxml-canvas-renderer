import { CanvasContext } from "./TextUtils"

export function debugRender(ctx: CanvasContext, x: number, y: number, maxWidth: number, height: number, color: string | undefined) {
    if (ctx.__debugInlineTextBoxes) {
      ctx.save?.()
      try {
        ctx.strokeStyle = color || '#ff0000'
        ctx.lineWidth = 1
        ctx.strokeRect?.(x, y, maxWidth, height)
      } catch (e) {
        // 调试描边失败不影响正常渲染
      }

      ctx.restore?.()
    }
  }