import { Phone } from "lucide-react";
import { Icone } from "@/composants/icones";

/** Le numéro à toucher pour appeler. */
export const Telephone = ({ numero, suite = "" }: { numero: string | null; suite?: string }) =>
  numero && (
    <a className={`ferm-tel ${suite}`} href={`tel:${numero}`}>
      <Icone icone={Phone} />
      {numero}
    </a>
  );
