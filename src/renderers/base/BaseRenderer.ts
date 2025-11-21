// miniprogram/utils/markdown-renderer/renderers/base/BaseRenderer.ts

import { TowxmlNode, Layout, RenderOptions, RenderContext } from '../../types'
import { debugRender } from '../../utils/Debugger'
import { TextUtils } from '../../utils/TextUtils'

export abstract class BaseRenderer {
  protected context: RenderContext

  constructor(context: RenderContext) {
    this.context = context
  }

  /**
   * 模板方法：定义渲染流程
   */
  render(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout {
    // 1. 保存状态
    this.context.saveState()
    
    // 2. 执行具体渲染（子类实现）
    const newLayout = this.renderInternal(node, layout, options)

    console.log('BaseRenderer', TextUtils.getNodeText(node), this.constructor.name, node, layout, newLayout, options)
    
    // 3. 恢复状态
    this.context.restoreState()
    
    return newLayout
  }

  /**
   * 子类实现具体渲染逻辑
   */
  protected abstract renderInternal(node: TowxmlNode, layout: Layout, options?: RenderOptions): Layout

  protected debugRender(x: number, y: number, maxWidth: number, height: number, color: string | undefined) {
    if ((this.context.ctx as any).__debugInlineTextBoxes) {
      try {
        debugRender(this.context.ctx, x, y, maxWidth, height, color)
      } catch (e) {
        // 调试描边失败不影响正常渲染
      }
    }
  }
}

