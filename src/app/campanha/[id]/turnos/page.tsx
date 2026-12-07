import { redirect } from "next/navigation";

// Turnos, Combate e Tempo agora ficam na Visão geral e no topo da campanha.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/campanha/${id}`);
}
