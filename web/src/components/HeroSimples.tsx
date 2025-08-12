"use client";

export default function HeroSimple({ src, fit = "cover" }: { src: string; fit?: "contain" | "cover" }) {
  return (
    <section className="relative h-[420px] sm:h-[520px] md:h-[600px] w-full overflow-hidden rounded-2xl bg-gray-100 shadow ring-1 ring-black/5">
      <img src={src} alt="Banner" className={`h-full w-full object-${fit}`} />
    </section>
  );
}
