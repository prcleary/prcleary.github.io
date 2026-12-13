import fs from "node:fs/promises"
import path from "node:path"
import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import {
  buildContentIndex,
  contentIndexOptions,
  generateRSSFeed,
  type ContentIndexMap,
} from "./quartz/plugins/builtins/contentIndex"
import type { QuartzEmitterPluginInstance } from "./quartz/plugins/types"
import type { FilePath } from "./quartz/util/path"

const config = await loadQuartzConfig()

// The built-in RSS emitter (disabled in quartz.config.yaml) covers every page.
// Emit the feed with only Blog posts, newest first, so the home page and notes
// stay out of it. Reuses Quartz's own content index and RSS formatting.
const BlogRss: QuartzEmitterPluginInstance = {
  name: "BlogRss",
  async emit(ctx, content) {
    const opts = contentIndexOptions(ctx)
    const index =
      (ctx.contentIndex as ContentIndexMap | undefined) ?? buildContentIndex(ctx, content, opts)
    const posts: ContentIndexMap = new Map(
      [...index].filter(([slug]) => slug.startsWith("blog/") && slug !== "blog/index"),
    )
    const xml = generateRSSFeed(ctx.cfg.configuration, posts, opts.rssLimit)
    const out = path.join(ctx.argv.output, `${opts.rssSlug ?? "index"}.xml`) as FilePath
    await fs.writeFile(out, xml)
    return [out]
  },
}

config.plugins.emitters.push(BlogRss)

export default config
export const layout = await loadQuartzLayout()
