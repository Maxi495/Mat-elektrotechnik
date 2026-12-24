import urkundeIso from "@/bilder/urkunde-iso-9001-2015.webp";
import urkundeJubilaeum from "@/bilder/urkunde-germering-jubilaeum-15.webp";
import urkundeGratulation from "@/bilder/urkunde-germering-gratulation-elmar.webp";
import { firma } from "@/daten/firma";
import { Grossbild } from "./Grossbild";

/** ISO-Zertifikat und die zwei Schreiben der Stadt Germering nebeneinander, auf "Über uns" und "Karriere". */
export function Urkunden() {
  const iso = firma.zertifikat;
  return (
    <div className="urkunden" data-reihe>
      <Grossbild
        foto={{
          src: urkundeIso,
          alt: `Zertifikat der ${iso.stelle}: Die Mat-Elektrotechnik GmbH erfüllt die Norm ${iso.norm}, Zertifikat Nummer ${iso.nummer}, gültig bis ${iso.gueltigBis}`,
        }}
        sizes="(min-width: 900px) 30vw, 92vw"
        unterschrift={
          <>
            <strong>{iso.norm}</strong>
            {` Zertifikat Nr. ${iso.nummer} der ${iso.stelle}, erstmals am ${iso.erstmals}, gültig bis ${iso.gueltigBis}.`}
          </>
        }
      />
      <Grossbild
        foto={{
          src: urkundeJubilaeum,
          alt: "Urkunde der Stadt Germering „Jubiläum 15“ für die Mat-Elektrotechnik GmbH vom April 2025, unterschrieben von Oberbürgermeister Andreas Haas",
        }}
        sizes="(min-width: 900px) 30vw, 92vw"
        unterschrift={
          <>
            <strong>15 Jahre in Germering</strong> Urkunde der Stadt Germering zum Firmenjubiläum, April 2025.
          </>
        }
      />
      <Grossbild
        foto={{
          src: urkundeGratulation,
          alt: "Schreiben der Stadt Germering „Gratulation“ zum Markenpreis ELMAR 2023 vom April 2025, unterschrieben von Oberbürgermeister Andreas Haas",
        }}
        sizes="(min-width: 900px) 30vw, 92vw"
        unterschrift={
          <>
            <strong>Glückwunsch zum ELMAR</strong> Schreiben der Stadt Germering zum Markenpreis, April 2025.
          </>
        }
      />
    </div>
  );
}
