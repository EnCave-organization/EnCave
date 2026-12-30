import { redirect } from "next/navigation";
import { emailConnecte } from "@/app/acces";
import { AttenteEnvoi } from "@/composants/attente";
import { Logo } from "@/composants/logo";
import { Toast } from "@/composants/toast";
import { trouverCave } from "@/db/offres";
import { cavesAValider, inscritDe, type CaveAValider } from "@/db/validation";
import { PAGE_VALIDER } from "@/domaine/connexion/regles";
import { quandInscrite } from "@/domaine/inscription/validation";
import { peutValiderCaves } from "@/lib/alertes";
import { annulerValidation, changerAdresse, validerCave } from "./actions";

export const metadata = { title: "Caves à valider · EnCave", robots: { index: false } };

function Carte({ cave, maintenant }: { cave: CaveAValider; maintenant: Date }) {
  return (
    <section className="ec-card">
      <h2 className="title-panel">{cave.nom}</h2>
      <p className="sum">
        {cave.commune ? `${cave.commune}, ` : ""}inscrite {quandInscrite(cave.depuis, maintenant)}
      </p>
      <dl className="ec-kv">
        <dt>Personne</dt>
        <dd>{cave.personne ?? "Inconnue"}</dd>
        <dt>Son e-mail</dt>
        <dd>{cave.email ?? "Inconnu"}</dd>
        <dt>Registre</dt>
        <dd>
          {cave.registreNom ?? "Pas dans le registre"}
          {cave.registreSite && (
            <>
              ,{" "}
              <a href={cave.registreSite} target="_blank" rel="noopener noreferrer">
                {cave.registreSite.replace(/^https?:\/\/(www\.)?/, "")}
              </a>
            </>
          )}
        </dd>
        {cave.antecedent && (
          <>
            <dt>Attention</dt>
            <dd>{cave.antecedent}</dd>
          </>
        )}
      </dl>
      <form action={validerCave.bind(null, cave.slug)}>
        <button type="submit" className="ec-btn ec-btn--primary ec-btn--block" aria-label={`Valider la cave : ${cave.nom}`}>
          Valider la cave
        </button>
        <AttenteEnvoi />
      </form>
    </section>
  );
}

/** Le message dit l'état lu en base, pas celui que l'adresse prétend. */
async function MessageRetour({ slug }: { slug: string }) {
  const cave = await trouverCave(slug);
  if (!cave || cave.demonstration || cave.validation === "refusee") return null;
  if (cave.validation === "en_attente") return <Toast key={`attente-${slug}`} texte={`${cave.nom} est de nouveau en attente.`} />;
  return (
    <Toast
      key={`validee-${slug}`}
      texte={`${cave.nom} est validée.`}
      annuler={
        <form action={annulerValidation.bind(null, slug)}>
          <button type="submit">Annuler</button>
          <AttenteEnvoi />
        </form>
      }
    />
  );
}

/** L'e-mail « ta cave est validée » n'est pas parti : ça reste affiché, car la cave attend cette réponse. */
async function CourrielPasParti({ slug }: { slug: string }) {
  const inscrit = await inscritDe(slug);
  if (!inscrit) return null;
  return (
    <div className="banner banner--attention" role="alert">
      <span className="t">
        <b>{inscrit.nom} ne sait pas encore qu&apos;elle est validée.</b> L&apos;e-mail n&apos;est pas parti.{" "}
        {inscrit.email ? <>Écris-lui à <a href={`mailto:${inscrit.email}`}>{inscrit.email}</a>.</> : "Elle n'a pas d'adresse : appelle-la."}
      </span>
    </div>
  );
}

/** Les caves inscrites qui attendent d'être vérifiées (D-125). Seule la boîte des alertes d'EnCave y entre. */
export default async function PageValider({ searchParams }: PageProps<"/valider">) {
  const q = await searchParams;
  const email = await emailConnecte();
  if (!email) redirect(`/connexion?suite=${encodeURIComponent(PAGE_VALIDER)}`);
  if (!peutValiderCaves(email)) {
    return (
      <main className="connexion inscription">
        <div className="connexion-boite a-valider">
          <p className="mark"><Logo complet /></p>
          <h1 className="title-page">Page réservée à EnCave</h1>
          <p className="sum">Tu es connecté avec {email}. Cette page s&apos;ouvre avec l&apos;adresse qui reçoit les alertes d&apos;EnCave.</p>
          <form action={changerAdresse}>
            <button type="submit" className="ec-btn ec-btn--block">
              Changer d&apos;adresse
            </button>
            <AttenteEnvoi />
          </form>
        </div>
      </main>
    );
  }
  const caves = await cavesAValider();
  const maintenant = new Date();
  return (
    <main className="connexion inscription">
      <div className="connexion-boite a-valider">
        <p className="mark"><Logo complet /></p>
        <h1 className="title-page">Caves à valider</h1>
        <p className="sum">
          {caves.length
            ? "Appelle au numéro du site de la cave ou de l'annuaire. Une fois validée, sa page est en ligne et ses messages partent."
            : "Aucune cave n'attend. Tu reçois un e-mail dès qu'une cave s'inscrit."}
        </p>
        {q.fait === "validee" && q.erreur === "courriel" && typeof q.plus === "string" && <CourrielPasParti slug={q.plus} />}
        {caves.map((c) => (
          <Carte key={c.slug} cave={c} maintenant={maintenant} />
        ))}
      </div>
      {typeof q.fait === "string" && typeof q.plus === "string" && <MessageRetour slug={q.plus} />}
    </main>
  );
}
