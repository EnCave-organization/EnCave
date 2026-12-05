import { describe, expect, it } from "vitest";
import { lireIcs } from "./lire-ics";
import { EVENEMENTS_MAX } from "./choix";

const FENETRE = { du: new Date("2026-12-01T00:00:00Z"), au: new Date("2028-01-01T00:00:00Z") };

const agenda = (...evenements: string[]) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Test//FR", ...evenements, "END:VCALENDAR", ""].join("\r\n");
const evt = (...lignes: string[]) => ["BEGIN:VEVENT", ...lignes, "END:VEVENT"].join("\r\n");

function lire(texte: string, fenetre = FENETRE) {
  const r = lireIcs(texte, fenetre);
  if (!r.ok) throw new Error(`lecture refusée : ${r.erreur}`);
  return r;
}
const iso = (d: Date) => d.toISOString().replace(".000Z", "Z");
const debuts = (texte: string, fenetre = FENETRE) => lire(texte, fenetre).evenements.map((e) => iso(e.debut));

const VTZ_WINDOWS = [
  "BEGIN:VTIMEZONE",
  "TZID:W. Europe Standard Time",
  "BEGIN:STANDARD",
  "DTSTART:16011028T030000",
  "RRULE:FREQ=YEARLY;INTERVAL=1;BYDAY=-1SU;BYMONTH=10",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0100",
  "END:STANDARD",
  "BEGIN:DAYLIGHT",
  "DTSTART:16010325T020000",
  "RRULE:FREQ=YEARLY;INTERVAL=1;BYDAY=-1SU;BYMONTH=3",
  "TZOFFSETFROM:+0100",
  "TZOFFSETTO:+0200",
  "END:DAYLIGHT",
  "END:VTIMEZONE",
].join("\r\n");

describe("lireIcs — heures", () => {
  it("lit une heure UTC", () => {
    const r = lire(agenda(evt("UID:a@x", "DTSTART:20261208T090000Z", "DTEND:20261208T100000Z", "SUMMARY:Réunion")));
    expect(r.evenements).toHaveLength(1);
    expect(iso(r.evenements[0].debut)).toBe("2026-12-08T09:00:00Z");
    expect(iso(r.evenements[0].fin)).toBe("2026-12-08T10:00:00Z");
    expect(r.evenements[0]).toMatchObject({ uid: "a@x", titre: "Réunion", journeeEntiere: false });
    expect(r.tronque).toBe(false);
  });
  it("lit l'heure de Zurich, en hiver puis en été", () => {
    expect(debuts(agenda(evt("UID:h", "DTSTART;TZID=Europe/Zurich:20261208T100000", "DTEND;TZID=Europe/Zurich:20261208T110000")))).toEqual(["2026-12-08T09:00:00Z"]);
    expect(debuts(agenda(evt("UID:e", "DTSTART;TZID=Europe/Zurich:20270701T100000", "DTEND;TZID=Europe/Zurich:20270701T110000")))).toEqual(["2027-07-01T08:00:00Z"]);
  });
  it("lit un fuseau d'un autre pays", () => {
    expect(debuts(agenda(evt("UID:ny", "DTSTART;TZID=America/New_York:20261208T100000", "DTEND;TZID=America/New_York:20261208T110000")))).toEqual(["2026-12-08T15:00:00Z"]);
  });
  it("lit un nom de fuseau Windows d'Outlook avec son VTIMEZONE", () => {
    const t = agenda(VTZ_WINDOWS, evt("UID:w", "DTSTART;TZID=W. Europe Standard Time:20261208T100000", "DTEND;TZID=W. Europe Standard Time:20261208T110000"));
    expect(debuts(t)).toEqual(["2026-12-08T09:00:00Z"]);
    const ete = agenda(VTZ_WINDOWS, evt("UID:w2", "DTSTART;TZID=W. Europe Standard Time:20270701T100000", "DTEND;TZID=W. Europe Standard Time:20270701T110000"));
    expect(debuts(ete)).toEqual(["2027-07-01T08:00:00Z"]);
  });
  it("lit un nom de fuseau Windows sans VTIMEZONE (table vers Zurich)", () => {
    expect(debuts(agenda(evt("UID:w", "DTSTART;TZID=W. Europe Standard Time:20270701T100000", "DTEND;TZID=W. Europe Standard Time:20270701T110000")))).toEqual(["2027-07-01T08:00:00Z"]);
    expect(debuts(agenda(evt("UID:r", "DTSTART;TZID=Romance Standard Time:20261208T100000")))).toEqual(["2026-12-08T09:00:00Z"]);
  });
  it("lit un autre nom Windows connu", () => {
    expect(debuts(agenda(evt("UID:p", "DTSTART;TZID=Pacific Standard Time:20261208T100000")))).toEqual(["2026-12-08T18:00:00Z"]);
  });
  it("lit une heure flottante comme une heure suisse", () => {
    expect(debuts(agenda(evt("UID:f", "DTSTART:20261208T100000", "DTEND:20261208T110000")))).toEqual(["2026-12-08T09:00:00Z"]);
  });
  it("lit un fuseau inconnu comme une heure suisse", () => {
    expect(debuts(agenda(evt("UID:i", "DTSTART;TZID=Fuseau Inventé:20261208T100000")))).toEqual(["2026-12-08T09:00:00Z"]);
  });
  it("lit un fuseau inconnu décrit par le VTIMEZONE du fichier (X-LIC-LOCATION)", () => {
    const vtz = ["BEGIN:VTIMEZONE", "TZID:Zone Perso", "X-LIC-LOCATION:Europe/London", "BEGIN:STANDARD", "DTSTART:19701025T020000", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0000", "END:STANDARD", "END:VTIMEZONE"].join("\r\n");
    expect(debuts(agenda(vtz, evt("UID:l", "DTSTART;TZID=Zone Perso:20261208T100000")))).toEqual(["2026-12-08T10:00:00Z"]);
  });
});

describe("lireIcs — journées entières et durées", () => {
  it("une journée entière va de minuit à minuit, heure suisse", () => {
    const [e] = lire(agenda(evt("UID:j", "DTSTART;VALUE=DATE:20261208", "DTEND;VALUE=DATE:20261209", "SUMMARY:Férié"))).evenements;
    expect(e.journeeEntiere).toBe(true);
    expect(iso(e.debut)).toBe("2026-12-07T23:00:00Z");
    expect(iso(e.fin)).toBe("2026-12-08T23:00:00Z");
  });
  it("une journée entière sur plusieurs jours", () => {
    const [e] = lire(agenda(evt("UID:j", "DTSTART;VALUE=DATE:20261208", "DTEND;VALUE=DATE:20261211"))).evenements;
    expect(iso(e.fin)).toBe("2026-12-10T23:00:00Z");
  });
  it("une journée entière sans fin dure un jour", () => {
    const [e] = lire(agenda(evt("UID:j", "DTSTART;VALUE=DATE:20261208"))).evenements;
    expect(iso(e.fin)).toBe("2026-12-08T23:00:00Z");
  });
  it("une journée entière dont la fin égale le début dure un jour", () => {
    const [e] = lire(agenda(evt("UID:j", "DTSTART;VALUE=DATE:20261208", "DTEND;VALUE=DATE:20261208"))).evenements;
    expect(iso(e.fin)).toBe("2026-12-08T23:00:00Z");
  });
  it("le jour du changement d'heure du printemps dure 23 heures (28.3.2027)", () => {
    const [e] = lire(agenda(evt("UID:p", "DTSTART;VALUE=DATE:20270328", "DTEND;VALUE=DATE:20270329"))).evenements;
    expect(iso(e.debut)).toBe("2027-03-27T23:00:00Z");
    expect(iso(e.fin)).toBe("2027-03-28T22:00:00Z");
  });
  it("le jour du changement d'heure de l'automne dure 25 heures (31.10.2027)", () => {
    const [e] = lire(agenda(evt("UID:a", "DTSTART;VALUE=DATE:20271031", "DTEND;VALUE=DATE:20271101"))).evenements;
    expect(iso(e.debut)).toBe("2027-10-30T22:00:00Z");
    expect(iso(e.fin)).toBe("2027-10-31T23:00:00Z");
  });
  it("lit DURATION quand il n'y a pas de DTEND", () => {
    const [e] = lire(agenda(evt("UID:d", "DTSTART:20261208T090000Z", "DURATION:PT1H30M"))).evenements;
    expect(iso(e.fin)).toBe("2026-12-08T10:30:00Z");
  });
  it("sans fin ni durée, un rendez-vous horaire dure 0", () => {
    const [e] = lire(agenda(evt("UID:z", "DTSTART:20261208T090000Z"))).evenements;
    expect(e.fin.getTime()).toBe(e.debut.getTime());
  });
});

describe("lireIcs — répétitions", () => {
  it("COUNT", () => {
    expect(debuts(agenda(evt("UID:c", "DTSTART:20261208T090000Z", "DTEND:20261208T100000Z", "RRULE:FREQ=WEEKLY;COUNT=3")))).toEqual(["2026-12-08T09:00:00Z", "2026-12-15T09:00:00Z", "2026-12-22T09:00:00Z"]);
  });
  it("UNTIL en UTC", () => {
    expect(debuts(agenda(evt("UID:u", "DTSTART:20261208T090000Z", "DTEND:20261208T100000Z", "RRULE:FREQ=DAILY;UNTIL=20261210T090000Z")))).toEqual(["2026-12-08T09:00:00Z", "2026-12-09T09:00:00Z", "2026-12-10T09:00:00Z"]);
  });
  it("UNTIL d'une journée entière", () => {
    expect(debuts(agenda(evt("UID:u", "DTSTART;VALUE=DATE:20261208", "DTEND;VALUE=DATE:20261209", "RRULE:FREQ=DAILY;UNTIL=20261210")))).toEqual(["2026-12-07T23:00:00Z", "2026-12-08T23:00:00Z", "2026-12-09T23:00:00Z"]);
  });
  it("INTERVAL", () => {
    expect(debuts(agenda(evt("UID:i", "DTSTART:20261208T090000Z", "RRULE:FREQ=WEEKLY;INTERVAL=2;COUNT=3")))).toEqual(["2026-12-08T09:00:00Z", "2026-12-22T09:00:00Z", "2027-01-05T09:00:00Z"]);
  });
  it("sans fin : développée dans la fenêtre seulement", () => {
    const fenetre = { du: new Date("2026-12-01T00:00:00Z"), au: new Date("2026-12-31T00:00:00Z") };
    expect(debuts(agenda(evt("UID:s", "DTSTART:20261208T090000Z", "RRULE:FREQ=WEEKLY")), fenetre)).toEqual(["2026-12-08T09:00:00Z", "2026-12-15T09:00:00Z", "2026-12-22T09:00:00Z", "2026-12-29T09:00:00Z"]);
  });
  it("commencée bien avant la fenêtre : seules les occurrences de la fenêtre restent", () => {
    const fenetre = { du: new Date("2026-12-01T00:00:00Z"), au: new Date("2026-12-20T00:00:00Z") };
    expect(debuts(agenda(evt("UID:v", "DTSTART:20200107T090000Z", "RRULE:FREQ=WEEKLY;BYDAY=TU")), fenetre)).toEqual(["2026-12-01T09:00:00Z", "2026-12-08T09:00:00Z", "2026-12-15T09:00:00Z"]);
  });
  it("garde l'heure locale à travers le changement d'heure du printemps", () => {
    const t = agenda(evt("UID:dst", "DTSTART;TZID=Europe/Zurich:20270316T100000", "DTEND;TZID=Europe/Zurich:20270316T110000", "RRULE:FREQ=WEEKLY;COUNT=3"));
    expect(debuts(t)).toEqual(["2027-03-16T09:00:00Z", "2027-03-23T09:00:00Z", "2027-03-30T08:00:00Z"]);
  });
  it("garde l'heure locale à travers le changement d'heure de l'automne", () => {
    const t = agenda(evt("UID:dst2", "DTSTART;TZID=Europe/Zurich:20271026T100000", "RRULE:FREQ=WEEKLY;COUNT=2"));
    expect(debuts(t)).toEqual(["2027-10-26T08:00:00Z", "2027-11-02T09:00:00Z"]);
  });
  it("une répétition en UTC ne suit pas le changement d'heure", () => {
    expect(debuts(agenda(evt("UID:utc", "DTSTART:20270323T090000Z", "RRULE:FREQ=WEEKLY;COUNT=2")))).toEqual(["2027-03-23T09:00:00Z", "2027-03-30T09:00:00Z"]);
  });
  it("EXDATE retire une occurrence", () => {
    const t = agenda(evt("UID:x", "DTSTART;TZID=Europe/Zurich:20261208T100000", "DTEND;TZID=Europe/Zurich:20261208T110000", "RRULE:FREQ=WEEKLY;COUNT=3", "EXDATE;TZID=Europe/Zurich:20261215T100000"));
    expect(debuts(t)).toEqual(["2026-12-08T09:00:00Z", "2026-12-22T09:00:00Z"]);
  });
  it("EXDATE d'une journée entière", () => {
    const t = agenda(evt("UID:x", "DTSTART;VALUE=DATE:20261208", "RRULE:FREQ=DAILY;COUNT=3", "EXDATE;VALUE=DATE:20261209"));
    expect(debuts(t)).toEqual(["2026-12-07T23:00:00Z", "2026-12-09T23:00:00Z"]);
  });
  it("RECURRENCE-ID déplace une occurrence", () => {
    const t = agenda(
      evt("UID:m", "DTSTART:20261208T090000Z", "DTEND:20261208T100000Z", "RRULE:FREQ=WEEKLY;COUNT=3", "SUMMARY:Serie"),
      evt("UID:m", "RECURRENCE-ID:20261215T090000Z", "DTSTART:20261216T140000Z", "DTEND:20261216T150000Z", "SUMMARY:Déplacée"),
    );
    const r = lire(t);
    expect(r.evenements.map((e) => [iso(e.debut), e.titre])).toEqual([
      ["2026-12-08T09:00:00Z", "Serie"],
      ["2026-12-16T14:00:00Z", "Déplacée"],
      ["2026-12-22T09:00:00Z", "Serie"],
    ]);
  });
  it("RECURRENCE-ID annulée retire l'occurrence", () => {
    const t = agenda(
      evt("UID:m", "DTSTART:20261208T090000Z", "RRULE:FREQ=WEEKLY;COUNT=3"),
      evt("UID:m", "RECURRENCE-ID:20261215T090000Z", "DTSTART:20261215T090000Z", "STATUS:CANCELLED"),
    );
    expect(debuts(t)).toEqual(["2026-12-08T09:00:00Z", "2026-12-22T09:00:00Z"]);
  });
  it("une répétition pathologique s'arrête au garde-fou, vite", () => {
    const t0 = Date.now();
    const r = lireIcs(agenda(evt("UID:p", "DTSTART:20000101T000000Z", "RRULE:FREQ=SECONDLY")), FENETRE);
    expect(r.ok).toBe(true);
    expect(Date.now() - t0).toBeLessThan(5000);
  });
});

describe("lireIcs — ce qui est ignoré ou caché", () => {
  const base = ["DTSTART:20261208T090000Z", "DTEND:20261208T100000Z"];
  it("ignore transparent, libre, annulé et les événements d'EnCave", () => {
    const t = agenda(
      evt("UID:t", ...base, "TRANSP:TRANSPARENT"),
      evt("UID:l", ...base, "X-MICROSOFT-CDO-BUSYSTATUS:FREE"),
      evt("UID:c", ...base, "STATUS:CANCELLED"),
      evt("UID:reservation-1001@encave", ...base),
      evt("UID:ok", ...base),
    );
    expect(lire(t).evenements.map((e) => e.uid)).toEqual(["ok"]);
  });
  it("un rendez-vous provisoire bloque", () => {
    expect(lire(agenda(evt("UID:p", ...base, "STATUS:TENTATIVE", "X-MICROSOFT-CDO-BUSYSTATUS:TENTATIVE"))).evenements).toHaveLength(1);
  });
  it("un rendez-vous privé n'a pas de titre", () => {
    const t = agenda(evt("UID:a", ...base, "CLASS:PRIVATE", "SUMMARY:Médecin"), evt("UID:b", ...base, "CLASS:CONFIDENTIAL", "SUMMARY:RH"), evt("UID:c", ...base, "CLASS:PUBLIC", "SUMMARY:Salon"));
    expect(lire(t).evenements.map((e) => e.titre)).toEqual([null, null, "Salon"]);
  });
  it("un rendez-vous sans titre a un titre vide", () => {
    expect(lire(agenda(evt("UID:a", ...base))).evenements[0].titre).toBeNull();
  });
});

describe("lireIcs — forme du fichier", () => {
  it("défait le repli des lignes et les échappements, garde les accents", () => {
    const t = agenda(evt("UID:a", "DTSTART:20261208T090000Z", "SUMMARY:Dégustation\\, Château de la Soie\; ", " salle d'été à l'étage ✓"));
    expect(lire(t).evenements[0].titre).toBe("Dégustation, Château de la Soie; salle d'été à l'étage ✓");
  });
  it("lit un fichier à fins de ligne LF et avec BOM", () => {
    const t = "﻿" + agenda(evt("UID:a", "DTSTART:20261208T090000Z", "SUMMARY:Ok")).replace(/\r\n/g, "\n");
    expect(lire(t).evenements).toHaveLength(1);
  });
  it("respecte la fenêtre : avant et après sont écartés, un chevauchement reste", () => {
    const t = agenda(
      evt("UID:avant", "DTSTART:20261120T090000Z", "DTEND:20261120T100000Z"),
      evt("UID:chevauche", "DTSTART:20261130T230000Z", "DTEND:20261201T010000Z"),
      evt("UID:dedans", "DTSTART:20261208T090000Z", "DTEND:20261208T100000Z"),
      evt("UID:apres", "DTSTART:20280102T090000Z", "DTEND:20280102T100000Z"),
    );
    expect(lire(t).evenements.map((e) => e.uid)).toEqual(["chevauche", "dedans"]);
  });
  it("écarte un événement mal formé sans faire échouer le reste", () => {
    const t = agenda(evt("UID:casse", "DTSTART:pas-une-date"), evt("UID:sans-debut", "SUMMARY:rien"), evt("UID:bon", "DTSTART:20261208T090000Z"));
    expect(lire(t).evenements.map((e) => e.uid)).toEqual(["bon"]);
  });
  it("tronque au plafond et le signale", () => {
    const tous = Array.from({ length: EVENEMENTS_MAX + 5 }, (_, i) => evt(`UID:e${i}`, `DTSTART:${new Date(Date.UTC(2026, 11, 8, 0, 0) + i * 60_000).toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`));
    const r = lire(agenda(...tous));
    expect(r.evenements).toHaveLength(EVENEMENTS_MAX);
    expect(r.tronque).toBe(true);
  });
  it("trie par début", () => {
    const t = agenda(evt("UID:b", "DTSTART:20261209T090000Z"), evt("UID:a", "DTSTART:20261208T090000Z"));
    expect(lire(t).evenements.map((e) => e.uid)).toEqual(["a", "b"]);
  });
  it.each([
    ["une page HTML", "<!DOCTYPE html><html><body>Connexion</body></html>"],
    ["un texte vide", ""],
    ["du JSON", '{"erreur":"non"}'],
    ["un agenda cassé", "BEGIN:VCALENDAR\r\nceci n'est pas une ligne"],
  ])("%s n'est pas un agenda", (_nom, texte) => {
    expect(lireIcs(texte, FENETRE)).toEqual({ ok: false, erreur: "pas_un_agenda" });
  });
  it("un agenda vide est un agenda", () => {
    expect(lire(agenda())).toEqual({ ok: true, evenements: [], tronque: false });
  });
});
