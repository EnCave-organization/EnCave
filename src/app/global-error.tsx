"use client";

import "./globals.css";
import ErreurVisiteur from "./r/error";

export default function ErreurGlobale({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="fr">
      <body>
        <ErreurVisiteur error={error} retry={retry} />
      </body>
    </html>
  );
}
