import { notFound } from "next/navigation";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { Icone } from "@/composants/icones";
import { lireAide } from "@/lib/aide";
import { caveOu404 } from "../donnees";

export const metadata = { title: "Un souci ? · EnCave" };

/** Joindre EnCave, pour tous les rôles. Le contact vient de la configuration ; sans contact, la page n'existe pas. */
export default async function PageAide({ params }: PageProps<"/cave/[slug]/aide">) {
  const { slug } = await params;
  const cave = await caveOu404(slug, "agenda");
  const aide = lireAide(cave);
  if (!aide) notFound();
  const moyens = [
    { ...aide.telephone, verbe: "Appeler le", icone: Phone },
    { ...aide.whatsapp, verbe: "WhatsApp au", icone: MessageCircle },
    { ...aide.email, verbe: "Écrire à", icone: Mail },
  ].filter((m) => m.lien);
  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Un souci ?</h1>
          <p className="sum">
            Dis-nous ce qui bloque, avec tes mots.{aide.delai && ` On te répond ${aide.delai}.`}
          </p>
        </div>
      </div>
      <div className="aide">
        {moyens.map((m, i) => (
          <a key={m.lien} className={i ? "ec-btn" : "ec-btn ec-btn--primary"} href={m.lien}>
            <Icone icone={m.icone} />
            {m.verbe} {m.texte}
          </a>
        ))}
      </div>
    </>
  );
}
