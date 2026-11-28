import { publicClient } from "@/lib/supabase/public";
import type { PageBlock } from "@/lib/types";
import { Card } from "./ui";
import { Markdown } from "./Markdown";
import { Masonry } from "./Masonry";
import { ExtraFields } from "./edit/ExtraFields";
import { AddBlock, BlockControls } from "./edit/PageEdit";

/** Cards livres de uma página, criados pelo Mestre. `top`: regras no alto da página, em largura total. */
export async function PageBlocks({ page, top = false }: { page: string; top?: boolean }) {
  const { data } = await publicClient().from("page_blocks").select("*").eq("page", page).order("sort_order").order("created_at");
  const blocks = (data ?? []) as PageBlock[];
  const card = (b: PageBlock) => <Card title={b.title} actions={<BlockControls block={b} />}>{b.body_md && <div className="text-sm"><Markdown source={b.body_md} /></div>}<ExtraFields fields={b.extra_fields} /></Card>;
  return (
    <div className={top ? "mb-6 space-y-4" : blocks.length ? "mt-8" : ""}>
      {top ? blocks.map((b) => <div key={b.id}>{card(b)}</div>)
        : blocks.length > 0 && <Masonry maxCols={2} items={blocks.map((b) => ({ key: b.id, node: card(b) }))} />}
      {!top && <AddBlock page={page} />}
    </div>
  );
}
