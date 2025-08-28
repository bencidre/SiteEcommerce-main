/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect, useState, useTransition } from 'react';

type Promocao = {
  id: number;
  emPromocao: boolean;
  descontoPercent: number | null;
  promoIniciaEm: string | null;   // ISO string
  promoTerminaEm: string | null;  // ISO string
};

function toLocalInputValue(iso: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const mi = pad(d.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`; // <input type="datetime-local" />
}

function fromLocalInputValue(value: string) {
  // value vem como 'YYYY-MM-DDTHH:mm' no fuso local
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

export default function PromoCard({ id }: { id: number }) {
  const [data, setData] = useState<Promocao | null>(null);
  const [loading, setLoading] = useState(false);
  const [isSaving, startSaving] = useTransition();

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/produtos/${id}/promocao`, { cache: 'no-store' });
        if (!res.ok) throw new Error(await res.text());
        const json: Promocao = await res.json();
        if (alive) setData(json);
      } catch (e) {
        console.error('Falha ao carregar promoção', e);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [id]);

  async function salvar() {
    if (!data) return;
    startSaving(async () => {
      try {
        const body: any = { emPromocao: data.emPromocao };
        if (data.emPromocao) {
          body.descontoPercent = data.descontoPercent ?? 1;
          body.promoIniciaEm = data.promoIniciaEm;
          body.promoTerminaEm = data.promoTerminaEm;
        }
        const res = await fetch(`/api/produtos/${id}/promocao`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error(await res.text());
        const updated = await res.json();
        setData(updated);
        alert('Promoção salva!');
      } catch (e) {
        console.error('Erro ao salvar promoção', e);
        alert('Erro ao salvar promoção');
      }
    });
  }

  if (loading || !data) {
    return <div className="rounded-lg border p-4">Carregando promoção…</div>;
  }

  return (
    <div className="rounded-lg border p-4 space-y-3">
      <div className="flex items-center gap-2">
        <input
          id="promo-on"
          type="checkbox"
          checked={!!data.emPromocao}
          onChange={(e) => setData({ ...data, emPromocao: e.target.checked })}
        />
        <label htmlFor="promo-on" className="font-medium">Ativar promoção</label>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex flex-col">
          <label className="text-sm text-gray-600">Desconto (%)</label>
          <input
            type="number"
            min={1}
            max={90}
            disabled={!data.emPromocao}
            value={data.descontoPercent ?? ''}
            onChange={(e) => {
              const v = e.target.value === '' ? null : Math.max(1, Math.min(90, Math.round(Number(e.target.value) || 0)));
              setData({ ...data, descontoPercent: v });
            }}
            className="rounded border px-3 py-2"
            placeholder="Ex.: 15"
          />
        </div>

        <div className="flex flex-col">
          <label className="text-sm text-gray-600">Início</label>
          <input
            type="datetime-local"
            disabled={!data.emPromocao}
            value={toLocalInputValue(data.promoIniciaEm)}
            onChange={(e) => setData({ ...data, promoIniciaEm: fromLocalInputValue(e.target.value) })}
            className="rounded border px-3 py-2"
          />
        </div>

        <div className="flex flex-col">
          <label className="text-sm text-gray-600">Término</label>
          <input
            type="datetime-local"
            disabled={!data.emPromocao}
            value={toLocalInputValue(data.promoTerminaEm)}
            onChange={(e) => setData({ ...data, promoTerminaEm: fromLocalInputValue(e.target.value) })}
            className="rounded border px-3 py-2"
          />
        </div>
      </div>

      <div className="pt-2">
        <button
          onClick={salvar}
          disabled={isSaving}
          className="rounded-md bg-black text-white px-4 py-2 disabled:opacity-60"
        >
          {isSaving ? 'Salvando…' : 'Salvar promoção'}
        </button>
      </div>
    </div>
  );
}
