// server component – carrega o client com o id
import EditClient from "./EditClient";

export default function Page({ params }: { params: { id: string } }) {
  return <EditClient id={params.id} />;
}