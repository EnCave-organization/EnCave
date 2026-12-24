export function Prevenir({ telephone }: { telephone?: string | null }) {
  return <>
    Rien ne lui sera envoyé : préviens-le toi-même.{" "}
    {telephone && <a className="ec-btn ec-btn--quiet" href={"tel:" + telephone}>{telephone}</a>}
  </>;
}
