import EditClient from "./EditClient";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params; // 👈 precisa aguardar
  return <EditClient id={id} />;
}
