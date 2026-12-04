import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Archive, CalendarDays, Copy, Ellipsis, Pencil, Undo2 } from "lucide-react";
import { Icone } from "@/composants/icones";
import { MenuFlottant } from "@/composants/menu-flottant";
import { archiver, dupliquer, restaurer } from "./actions";

/** Le menu « … » d'une offre (maquette : offerMenu). Fonctionne sans JavaScript. */
export function MenuOffre({ slug, id, titre, archivee }: { slug: string; id: string; titre: string; archivee: boolean }) {
  return (
    <MenuFlottant
      className="menu-offre lift c-end"
      resume={
        <summary className="ec-btn ec-btn--icon" aria-label={`Actions pour ${titre}`}>
          <Icone icone={Ellipsis} />
        </summary>
      }
    >
      <div className="ec-menu" role="menu">
        {archivee ? (
          <form action={restaurer.bind(null, slug, id)}>
            <button type="submit" role="menuitem">
              <Icone icone={Undo2} />
              <span>
                Remettre en service<small>Elle revient dans les offres</small>
              </span>
            </button>
            <AttenteEnvoi />
          </form>
        ) : (
          <>
            <Lien role="menuitem" href={`/cave/${slug}/offres/${id}`}>
              <Icone icone={Pencil} />
              <span>Modifier</span>
            </Lien>
            <Lien role="menuitem" href={`/cave/${slug}/offres/${id}/disponibilites`}>
              <Icone icone={CalendarDays} />
              <span>
                Disponibilités<small>Créneaux, dates, fermetures</small>
              </span>
            </Lien>
          </>
        )}
        <form action={dupliquer.bind(null, slug, id)}>
          <button type="submit" role="menuitem">
            <Icone icone={Copy} />
            <span>
              Dupliquer<small>Crée un brouillon à partir de celle-ci</small>
            </span>
          </button>
          <AttenteEnvoi />
        </form>
        {!archivee && (
          <>
            <hr />
            <form action={archiver.bind(null, slug, id)}>
              <button type="submit" role="menuitem">
                <Icone icone={Archive} />
                <span>
                  Archiver<small>Ses réservations sont conservées</small>
                </span>
              </button>
              <AttenteEnvoi />
            </form>
          </>
        )}
      </div>
    </MenuFlottant>
  );
}
