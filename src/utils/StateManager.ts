// miniprogram/utils/markdown-renderer/utils/StateManager.ts

export interface CanvasState {
  font: string
  fillStyle: string
  strokeStyle: string
}

export class StateManager {
  private stateStack: CanvasState[] = []
  private ctx: any

  constructor(ctx: any) {
    this.ctx = ctx
  }

  /**
   * 保存当前渲染状态
   */
  saveState(): void {
    this.stateStack.push({
      font: this.ctx.font,
      fillStyle: this.ctx.fillStyle as string,
      strokeStyle: this.ctx.strokeStyle as string
    })
  }

  /**
   * 恢复渲染状态
   */
  restoreState(): void {
    if (this.stateStack.length > 0) {
      const state = this.stateStack.pop()!
      this.ctx.font = state.font
      this.ctx.fillStyle = state.fillStyle
      this.ctx.strokeStyle = state.strokeStyle
    }
  }
}

