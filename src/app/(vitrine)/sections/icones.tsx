/** Les icônes de la landing : une planche (sprite) posée une fois en haut de page, puis `<Icone nom="..."/>`. */
export function Sprite() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9" /></symbol>
      <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></symbol>
    </svg>
  );
}

export function Icone({ nom }: { nom: "arrow" | "plus" }) {
  return (
    <svg className="ic" aria-hidden="true">
      <use href={`#i-${nom}`} />
    </svg>
  );
}
