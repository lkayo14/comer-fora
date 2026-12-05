import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-coral-text">
        404
      </p>
      <h1 className="mt-2 font-editorial text-3xl font-semibold text-ink">
        Página não encontrada
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        O endereço acessado não faz parte do protótipo Comer Fora.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-full bg-coral px-6 text-sm font-semibold text-white hover:bg-coral-hover"
      >
        Voltar para o início
      </Link>
    </div>
  );
}
