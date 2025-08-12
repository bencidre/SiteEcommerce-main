"use client";
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto my-24 max-w-lg text-center">
      <h1 className="text-2xl font-semibold">Ops! Algo deu errado.</h1>
      <p className="mt-2 text-gray-600">{error.message}</p>
      <button onClick={reset} className="mt-6 rounded-md bg-gray-900 px-4 py-2 text-white">Tentar novamente</button>
    </main>
  );
}
