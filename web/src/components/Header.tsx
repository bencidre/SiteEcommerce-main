import Link from "next/link";
import Image from "next/image";

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/logo.png" alt="Logo" width={28} height={28} />
          <span className="text-lg font-semibold tracking-tight">Meu E-commerce</span>
        </Link>

        <nav className="flex items-center gap-4">
          <Link href="/produtos" className="text-sm text-gray-600 hover:text-gray-900">
            Produtos
          </Link>
          <Link
            href="/login"
            className="rounded-full bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Entrar
          </Link>
        </nav>
      </div>
    </header>
  );
}
