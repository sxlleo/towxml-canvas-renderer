// miniprogram/utils/markdown-renderer/renderers/linebreak/LineBreakRenderer.ts

import { BaseRenderer } from '../base/BaseRenderer'
import { TowxmlNode, Layout } from '../../types'
import { NodeMatcher } from '../../helpers/NodeMatcher'

export class LineBreakRenderer extends BaseRenderer {
  static matches(n: TowxmlNode): boolean {
    return NodeMatcher.isLineBreak(n)
  }

  protected renderInternal(_node: TowxmlNode, layout: Layout): Layout {
    return layout
  }
}


