"use client";

import "./globals.css";
import ErreurVisiteur from "./r/error";

export default function ErreurGlobale({ retry }: { retry: () => void }) {
  return (
    <html lang="fr">
      <body>
        <ErreurVisiteur retry={retry} />
      </body>
    </html>
  );
}
