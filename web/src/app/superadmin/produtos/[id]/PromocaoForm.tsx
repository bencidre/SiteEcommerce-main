/* eslint-disable @typescript-eslint/no-explicit-any */
// web/src/app/admin/produtos/[id]/PromocaoForm.tsx
"use client";
import { useState } from "react";
import { salvarPromocao } from "@/lib/api";

export default function PromocaoForm({ produto }: { produto: any }) {
  const [emPromocao, setEmPromocao] = useState(!!produto?.emPromocao);
  const [descontoPercent, setDescontoPercent] = useState<number | "">(produto?.descontoPercent ?? "");
  const [promoIniciaEm, setPromoIniciaEm] = useState<string>(
    produto?.promoIniciaEm ? new Date(produto.promoIniciaEm).toISOString().slice(0, 16) : ""
  );
  const [promoTerminaEm, setPromoTerminaEm] = useState<string>(
    produto?.promoTerminaEm ? new Date(produto.promoTerminaEm).toISOString().slice(0, 16) : ""
  );

  async function onSave() {
    const payload: any = { emPromocao };
    if (emPromocao) {
      payload.descontoPercent = Number(descontoPercent);
      payload.promoIniciaEm = promoIniciaEm ? new Date(promoIniciaEm).toISOString() : null;
      payload.promoTerminaEm = promoTerminaEm ? new Date(promoTerminaEm).toISOString() : null;
    }
    await salvarPromocao(Number(produto.id), payload);
    alert("Promoção salva!");
  }

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={emPromocao} onChange={(e) => setEmPromocao(e.target.checked)} />
        Ativar promoção
      </label>

      {emPromocao && (
        <>
          <label className="block">
            <span className="text-sm">Percentual (%)</span>
            <input
              type="number"
              min={1}
              max={90}
              value={descontoPercent}
              onChange={(e) => setDescontoPercent(e.target.value === "" ? "" : Number(e.target.value))}
              className="border rounded px-2 py-1 w-32"
            />
          </label>

          <div className="flex gap-4">
            <label className="block">
              <span className="text-sm">Início</span>
              <input type="datetime-local" value={promoIniciaEm} onChange={(e) => setPromoIniciaEm(e.target.value)} className="border rounded px-2 py-1" />
            </label>
            <label className="block">
              <span className="text-sm">Fim</span>
              <input type="datetime-local" value={promoTerminaEm} onChange={(e) => setPromoTerminaEm(e.target.value)} className="border rounded px-2 py-1" />
            </label>
          </div>
        </>
      )}

      <button onClick={onSave} className="px-4 py-2 rounded bg-black text-white">Salvar promoção</button>
    </div>
  );
}
