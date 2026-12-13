import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Seite nicht gefunden · Real Wrapped" };

/** Unbekannte Adresse: in der Sprache und im Stil der App statt der Next-Standardseite. */
export default function NotFound() {
  return (
    <main className="max-w-[96rem] mx-auto px-4 md:px-8 xl:px-12 pt-6">
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center">
        <p className="text-sm text-night-light tabular-nums">Fehler 404</p>
        <h1 className="text-2xl md:text-4xl font-bold tracking-[-0.035em] leading-[1.05] mt-3">
          Diese Seite gibt es nicht
        </h1>
        <p className="text-night-light mt-4 max-w-sm">
          Der Link ist veraltet oder falsch geschrieben.
        </p>
        <Link href="/" className="btn-primary mt-8">
          Zur Übersicht
        </Link>
      </div>
    </main>
  );
}
