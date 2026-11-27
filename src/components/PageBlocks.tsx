import { publicClient } from "@/lib/supabase/public";
import type { PageBlock } from "@/lib/types";
import { Card } from "./ui";
import { Markdown } from "./Markdown";
import { Masonry } from "./Masonry";
import { ExtraFields } from "./edit/ExtraFields";
import { AddBlock, BlockControls } from "./edit/PageEdit";

/** Cards livres de uma página, criados pelo Mestre. */
export async function PageBlocks({ page }: { page: string }) {
  const { data } = await publicClient().from("page_blocks").select("*").eq("page", page).order("sort_order").order("created_at");
  const blocks = (data ?? []) as PageBlock[];
  return (
    <div className={blocks.length ? "mt-8" : ""}>
      {blocks.length > 0 && <Masonry maxCols={2} items={blocks.map((b) => ({
        key: b.id,
        node: <Card title={b.title} actions={<BlockControls block={b} />}>{b.body_md && <div className="text-sm"><Markdown source={b.body_md} /></div>}<ExtraFields fields={b.extra_fields} /></Card>,
      }))} />}
      <AddBlock page={page} />
    </div>
  );
}
