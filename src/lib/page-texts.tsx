import { publicClient } from "@/lib/supabase/public";
import { EditableText } from "@/components/edit/PageEdit";

/** Textos fixos das páginas: o código traz o original e o Mestre pode sobrescrever direto na página. */
export async function pageTexts(prefix: string) {
  const { data } = await publicClient().from("page_texts").select("key,value").like("key", `${prefix}.%`);
  const saved = new Map(((data ?? []) as { key: string; value: string }[]).map((r) => [r.key, r.value]));
  return (key: string, fallback: string, label: string) => {
    const k = `${prefix}.${key}`;
    return <EditableText k={k} value={saved.get(k) ?? fallback} fallback={fallback} label={label} />;
  };
}
