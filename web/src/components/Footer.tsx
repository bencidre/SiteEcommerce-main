import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-12 border-t border-gray-300 bg-gray-100">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Centraliza os blocos na largura do layout, sem centralizar o texto */}
        <div className="grid gap-8 sm:grid-cols-3 justify-items-center">
          <div className="w-full max-w-sm text-left">
            <h3 className="text-sm font-semibold tracking-tight text-gray-900">Sobre</h3>
            <p className="mt-3 text-sm text-gray-700">
              Meu E-commerce — produtos com preço justo e entrega rápida.
            </p>
          </div>

          <div className="w-full max-w-sm text-left">
            <h3 className="text-sm font-semibold tracking-tight text-gray-900">Links</h3>
            <ul className="mt-3 space-y-2 text-sm flex flex-col items-start">
              <li>
                <Link href="/produtos" className="text-gray-700 hover:text-gray-900">Produtos</Link>
              </li>
              <li>
                <Link href="/contato" className="text-gray-700 hover:text-gray-900">Contato</Link>
              </li>
              <li>
                <Link href="/politica-privacidade" className="text-gray-700 hover:text-gray-900">Privacidade</Link>
              </li>
            </ul>
          </div>

          <div className="w-full max-w-sm text-left">
            <h3 className="text-sm font-semibold tracking-tight text-gray-900">Redes sociais</h3>
            <div className="mt-3 flex items-center justify-center sm:justify-start gap-3">
              <a
                href="#"
                aria-label="Instagram"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-400 text-gray-700 hover:bg-gray-200"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                  <path d="M7 2C4.24 2 2 4.24 2 7v10c0 2.76 2.24 5 5 5h10c2.76 0 5-2.24 5-5V7c0-2.76-2.24-5-5-5H7zm0 2h10c1.67 0 3 1.33 3 3v10c0 1.67-1.33 3-3 3H7c-1.67 0-3-1.33-3-3V7c0-1.67 1.33-3 3-3zm11 1.5a1 1 0 100 2 1 1 0 000-2zM12 7a5 5 0 100 10 5 5 0 000-10zm0 2a3 3 0 110 6 3 3 0 010-6z" />
                </svg>
              </a>
              <a
                href="#"
                aria-label="Facebook"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-400 text-gray-700 hover:bg-gray-200"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                  <path d="M22 12a10 10 0 10-11.6 9.9v-7h-2.4V12h2.4V9.8c0-2.4 1.4-3.8 3.6-3.8 1 0 2 .2 2 .2v2.2h-1.1c-1.1 0-1.5.7-1.5 1.4V12h2.6l-.4 2.9h-2.2v7A10 10 0 0022 12z" />
                </svg>
              </a>
              <a
                href="#"
                aria-label="YouTube"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-400 text-gray-700 hover:bg-gray-200"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                  <path d="M21.6 7.2a2.8 2.8 0 00-2-2C18 5 12 5 12 5s-6 0-7.6.2a2.8 2.8 0 00-2 2A29.8 29.8 0 002 12a29.8 29.8 0 00.6 4.8 2.8 2.8 0 002 2C6 19 12 19 12 19s6 0 7.6-.2a2.8 2.8 0 002-2A29.8 29.8 0 0022 12a29.8 29.8 0 00-.4-4.8zM10 15V9l5 3-5 3z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-gray-300 pt-6 text-center text-xs text-gray-600">
          © {new Date().getFullYear()} Meu E-commerce — Todos os direitos reservados.
        </div>
      </div>
    </footer>
  );
}
