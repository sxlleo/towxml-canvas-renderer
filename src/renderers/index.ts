// miniprogram/utils/markdown-renderer/renderers/index.ts

import { BaseRenderer } from './base/BaseRenderer'
import { TextRenderer } from './text/TextRenderer'
import { LineBreakRenderer } from './linebreak/LineBreakRenderer'
import { HeadingRenderer } from './heading/HeadingRenderer'
import { ParagraphRenderer } from './paragraph/ParagraphRenderer'
import { CodeRenderer } from './code/CodeRenderer'
import { PreCodeRenderer } from './precode/PreCodeRenderer'
import { StrongRenderer } from './strong/StrongRenderer'
import { EmphasisRenderer } from './emphasis/EmphasisRenderer'
import { BlockquoteRenderer } from './blockquote/BlockquoteRenderer'
import { ListRenderer } from './list/ListRenderer'
import { ListItemRenderer } from './list/ListItemRenderer'
import { TableRenderer } from './table/TableRenderer'
import { HrRenderer } from './hr/HrRenderer'
import { HtmlTagRenderer } from './html/HtmlTagRenderer'
import { ImageRenderer } from './image/ImageRenderer'
import { RenderContext, TowxmlNode } from '../types'
// import { NodeMatcher } from '../helpers/NodeMatcher'

export class RenderFactory {
  private rendererClasses: (new (context: RenderContext) => BaseRenderer & { constructor: any })[] = []
  private context: RenderContext

  constructor(context: RenderContext) {
    this.context = context
    // 注册所有渲染器类（优先级：特殊规则优先）
    this.rendererClasses = [
      LineBreakRenderer, // 换行符应优先于纯文本
      TextRenderer,
      TableRenderer, // 表格需要优先匹配（可能是 view 标签）
      PreCodeRenderer, // pre -> code 结构需要优先于单独的 code/pre 匹配
      CodeRenderer, // 代码需要优先匹配（可能是 view 标签）
      ImageRenderer, // 图片需要优先匹配（可能是 view 标签）
      BlockquoteRenderer, // 引用需要先于行内样式匹配
      HeadingRenderer,
      ParagraphRenderer,
      HtmlTagRenderer, // HTML 标签渲染器（在段落之后，避免覆盖特定标签）
      StrongRenderer, // 粗体（行内）
      EmphasisRenderer, // 斜体（行内）
      ListRenderer,
      ListItemRenderer,
      HrRenderer
    ]
  }

  /**
   * 获取合适的渲染器
   */
  getRenderer(node: TowxmlNode): BaseRenderer | null {
    // 按注册顺序匹配（第一个匹配的类进行实例化并返回）
    for (const RendererClass of this.rendererClasses) {
      const matches = (RendererClass as any).matches
      if (typeof matches === 'function' && matches(node)) {
        return new RendererClass(this.context)
      }
    }
    
    return null
  }
}

