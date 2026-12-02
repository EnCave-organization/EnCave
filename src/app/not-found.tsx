import Link from "next/link";

/** Page introuvable : une cave, une offre ou une adresse qui n'existe pas (ou pas pour cette cave). */
export default function Introuvable() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 p-4 text-center">
      <h1 className="title-page">Page introuvable</h1>
      <p className="muted">Cette page n&apos;existe pas, ou elle n&apos;est pas à ta cave.</p>
      <Link className="lnk" href="/">
        Revenir à l&apos;accueil
      </Link>
    </main>
  );
}
