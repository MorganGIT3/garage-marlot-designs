import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Camera, Check, FileText, Keyboard, PencilLine, ScanLine, UserRound } from "lucide-react";
import { Bouton } from "@/components/ui/bouton";
import { Pastille } from "@/components/ui/divers";
import { AlerteErreur, BordIA, EtatIA } from "@/components/ia/ia";
import { Coche } from "@/components/anim/anim";
import { Plaque } from "@/components/vehicule/Plaque";
import { Silhouette } from "@/components/vehicule/Silhouette";
import { choisirPhoto, preparerImage, svgVersImage } from "@/lib/image";
import { carteGriseSpecimen } from "@/lib/specimens";
import { plaqueSaisie, plaqueValide } from "@/lib/format";
import { casseNom, devinerCarrosserie, nomClient, trouverParPlaque } from "@/lib/vehicules";
import { cn } from "@/lib/utils";
import { modeDemo } from "@/lib/api";
import { useDonnees } from "@/store/donnees";
import { CHAMPS_AFFICHES, usePieces, type CleChamp } from "./etat";

async function photoCarteGrise() {
  const f = await choisirPhoto({ camera: true });
  if (!f) return;
  const image = await preparerImage(f);
  void usePieces.getState().lireCarteGrise(image);
}

async function specimen() {
  const image = await svgVersImage(carteGriseSpecimen());
  void usePieces.getState().lireCarteGrise(image);
}

// ------------------------------------------------------------------ choix de départ

function Choix() {
  const choisirMode = usePieces((s) => s.choisirMode);
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="choix-depart carte relative overflow-hidden p-5 sm:p-7"
    >
      <div className="halo pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-bleu/20 blur-3xl" />
      <div className="halo pointer-events-none absolute -bottom-28 -left-16 size-64 rounded-full bg-violet/10 blur-3xl" />
      <div className="relative">
        <div className="flex items-center gap-2">
          <Pastille ton="bleu" point>
            Étape 1 · le véhicule
          </Pastille>
        </div>
        <h2 className="mt-4 text-[28px] font-extrabold leading-[1.1] tracking-tight sm:text-[34px]">
          Quelle voiture
          <br />
          <span className="texte-degrade">à réparer ?</span>
        </h2>
        <p className="mt-2 max-w-md text-[15px] text-doux">L'IA lit la carte grise et remplit la fiche du véhicule. Ou tape la plaque d'une voiture déjà connue.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Bouton variante="primaire" taille="xl" className="h-16 justify-start rounded-2xl px-5 text-[16px]" onClick={() => void photoCarteGrise()}>
            <span className="grid size-9 place-items-center rounded-xl bg-sur-accent/15">
              <Camera />
            </span>
            Photo de la carte grise
          </Bouton>
          <Bouton taille="xl" className="h-16 justify-start rounded-2xl px-5 text-[16px]" onClick={() => choisirMode("plaque")}>
            <span className="grid size-9 place-items-center rounded-xl bg-texte/[0.06]">
              <Keyboard />
            </span>
            Taper la plaque
          </Bouton>
        </div>
        <button
          type="button"
          onClick={() => void specimen()}
          className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-doux transition-colors hover:text-texte"
        >
          <FileText className="size-4" />
          Utiliser la carte grise <span className="font-semibold text-rouge-texte">SPÉCIMEN</span> (démo)
        </button>
      </div>
    </motion.div>
  );
}

// ------------------------------------------------------------------ saisie de plaque

function SaisiePlaque() {
  const vehicules = useDonnees((s) => s.vehicules);
  const clients = useDonnees((s) => s.clients);
  const { remplirDepuisFiche, choisirMode, chercherPlaque } = usePieces();
  const [valeur, setValeur] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const valide = plaqueValide(valeur);
  const trouve = valide ? trouverParPlaque(vehicules, valeur) : null;

  useEffect(() => {
    ref.current?.focus();
  }, []);

  useEffect(() => {
    if (trouve) {
      const t = setTimeout(() => remplirDepuisFiche(trouve.id), 350);
      return () => clearTimeout(t);
    }
  }, [trouve, remplirDepuisFiche]);

  // Démo : une plaque inconnue est « identifiée » comme par le fichier des immatriculations.
  useEffect(() => {
    if (modeDemo && valide && !trouve) {
      const t = setTimeout(() => void chercherPlaque(valeur), 450);
      return () => clearTimeout(t);
    }
  }, [valide, trouve, valeur, chercherPlaque]);

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="carte p-5 sm:p-7">
      <Pastille ton="bleu" point>
        Plaque d'immatriculation
      </Pastille>
      <label htmlFor="plaque" className="mt-4 block text-[15px] text-doux">
        Tape la plaque : on cherche la voiture dans tes fiches clients.
      </label>
      <div className="mt-5 flex justify-center">
        <div
          className={cn(
            "flex h-[78px] w-full max-w-[420px] items-stretch overflow-hidden rounded-[10px] bg-white shadow-[0_0_0_2px_rgba(0,0,0,0.6),0_12px_40px_-12px_var(--ombre-accent)] transition-shadow",
            valide && "shadow-[0_0_0_2px_rgba(0,0,0,0.6),0_0_0_5px_rgba(34,197,94,0.45)]",
          )}
        >
          <div className="flex w-12 flex-col items-center justify-center gap-1 bg-[#0b3fa8] text-white">
            <svg viewBox="0 0 20 20" className="size-6" aria-hidden>
              {Array.from({ length: 12 }).map((_, i) => (
                <circle key={i} cx={10 + Math.cos((i / 12) * Math.PI * 2) * 6.2} cy={10 + Math.sin((i / 12) * Math.PI * 2) * 6.2} r="1.25" fill="#ffd400" />
              ))}
            </svg>
            <span className="text-sm font-bold">F</span>
          </div>
          <input
            id="plaque"
            ref={ref}
            value={valeur}
            onChange={(e) => setValeur(plaqueSaisie(e.target.value))}
            placeholder="AB-123-CD"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            inputMode="text"
            className="min-w-0 flex-1 bg-transparent text-center text-[34px] font-extrabold tracking-[0.06em] text-[#111318] uppercase outline-none tabular placeholder:text-[#c4c8cf] sm:text-[40px]"
          />
          <div className="flex w-12 flex-col items-center justify-center gap-1 bg-[#0b3fa8] text-white">
            <span className="h-4 w-5 rounded-sm bg-white/85" />
            <span className="text-sm font-bold">94</span>
          </div>
        </div>
      </div>
      <div className="mt-5 min-h-12">
        <AnimatePresence mode="wait">
          {valide && trouve ? (
            <motion.div key="ok" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center justify-center gap-2 text-[15px] font-semibold text-vert-texte">
              <Check className="size-5" /> Trouvée dans tes fiches : {nomClient(clients.find((c) => c.id === trouve.client_id))}
            </motion.div>
          ) : valide && modeDemo ? (
            <motion.div key="siv" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex justify-center">
              <EtatIA>Recherche de la plaque</EtatIA>
            </motion.div>
          ) : valide ? (
            <motion.div key="inconnue" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-center">
              <p className="text-[15px] text-doux">Cette plaque n'est pas dans tes fiches. Prends la carte grise en photo pour lire le véhicule.</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <Bouton variante="primaire" onClick={() => void photoCarteGrise()}>
                  <Camera /> Photo de la carte grise
                </Bouton>
                <Bouton onClick={() => choisirMode("manuel")}>
                  <PencilLine /> Remplir à la main
                </Bouton>
              </div>
            </motion.div>
          ) : (
            <motion.p key="aide" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center text-sm text-pale">
              Format SIV : deux lettres, trois chiffres, deux lettres.
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <div className="mt-2 flex justify-center">
        <Bouton variante="fantome" taille="sm" onClick={() => choisirMode("choix")}>
          Retour
        </Bouton>
      </div>
    </motion.div>
  );
}

// ------------------------------------------------------------------ lecture et champs

function LigneChamp({ cle, libelle, index }: { cle: CleChamp; libelle: string; index: number }) {
  const champ = usePieces((s) => s.champs[cle]);
  const lecture = usePieces((s) => s.lecture);
  const mode = usePieces((s) => s.mode);
  const modifierChamp = usePieces((s) => s.modifierChamp);
  const [edition, setEdition] = useState(false);
  const recu = champ !== undefined;
  const editable = mode === "manuel" || (lecture === "fini" && edition);

  return (
    <div className={cn("flex min-h-[52px] items-center gap-3 border-b border-ligne/70 py-2 last:border-0", index === 0 && "pt-0")}>
      <div className="w-[118px] shrink-0 text-[13px] font-medium text-doux sm:w-[150px]">{libelle}</div>
      <div className="min-w-0 flex-1">
        {editable ? (
          <input
            defaultValue={champ?.valeur ?? ""}
            autoFocus={edition}
            onBlur={(e) => {
              modifierChamp(cle, cle === "immatriculation" ? plaqueSaisie(e.target.value) : e.target.value);
              setEdition(false);
            }}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            placeholder={libelle}
            className="h-9 w-full rounded-lg border border-ligne-2 bg-champ px-2.5 text-[15px] font-semibold outline-none focus:border-bleu/70"
          />
        ) : recu ? (
          <motion.button
            type="button"
            onClick={() => lecture === "fini" && setEdition(true)}
            initial={{ opacity: 0, x: 10, filter: "blur(6px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="flex w-full items-center gap-2 text-left"
          >
            {cle === "immatriculation" && champ.valeur ? (
              <Plaque numero={champ.valeur} taille="md" />
            ) : (
              <span className={cn("min-w-0 break-words text-[15px] font-semibold", !champ.valeur && "text-pale", cle === "vin" && "font-mono tracking-wide")}>
                {champ.valeur ?? "Illisible"}
              </span>
            )}
          </motion.button>
        ) : lecture === "en_cours" ? (
          <div className="squelette h-4 w-2/3 rounded-md" />
        ) : (
          <span className="text-pale">—</span>
        )}
        {recu && champ.alerte && !editable ? <p className="mt-0.5 text-xs text-ambre-texte">{champ.alerte}</p> : null}
      </div>
      <div className="w-6 shrink-0">
        <AnimatePresence>
          {recu && champ.valeur && !editable ? (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 20 }} className="block">
              <Check className={cn("size-[18px]", champ.alerte ? "text-ambre" : "text-vert")} />
            </motion.span>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Lecture() {
  const { mode, photo, lecture, erreurLecture, origine, vehiculeId, champs, choisirMode, definir } = usePieces();
  const clients = useDonnees((s) => s.clients);
  const vehicules = useDonnees((s) => s.vehicules);
  const connu = vehicules.find((v) => v.id === vehiculeId) ?? null;
  const client = connu ? clients.find((c) => c.id === connu.client_id) : null;
  const enCours = lecture === "en_cours";
  const pret = lecture === "fini" || mode === "manuel";
  const peutContinuer = pret && Boolean(champs.marque?.valeur || champs.modele?.valeur);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {mode === "photo" && photo ? (
        <BordIA actif={enCours} className="rounded-[var(--rayon-bloc,22px)]">
          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="carte relative overflow-hidden p-2">
            <div className="relative overflow-hidden rounded-2xl bg-black">
              <img src={photo} alt="Carte grise" className={cn("max-h-[340px] w-full object-contain transition-[filter] duration-700", enCours ? "brightness-[0.82]" : "brightness-100")} />
              {enCours ? (
                <div className="halo pointer-events-none absolute inset-0">
                  <div className="ligne-balayage absolute inset-x-0 top-0 h-[10%] bg-gradient-to-b from-transparent via-bleu/50 to-transparent shadow-[0_0_30px_var(--ombre-accent)]" />
                </div>
              ) : null}
            </div>
            <div className="flex items-center justify-between px-2 pb-1 pt-3">
              {enCours ? <EtatIA>L'IA lit la carte grise</EtatIA> : lecture === "fini" ? <span className="flex items-center gap-2 text-sm font-semibold text-vert-texte"><Coche taille={20} /> Carte grise lue</span> : <span className="text-sm text-doux">Carte grise</span>}
              <span className="flex items-center gap-1 text-xs text-pale">
                <ScanLine className="size-3.5" /> Lecture automatique
              </span>
            </div>
          </motion.div>
        </BordIA>
      ) : null}

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={cn("carte p-5", mode !== "photo" && "lg:col-span-2")}>
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="whitespace-nowrap text-[17px] font-bold">Fiche du véhicule</h3>
          {origine === "fiche" ? (
            <Pastille ton="vert">Trouvée dans tes fiches</Pastille>
          ) : origine === "plaque" ? (
            <Pastille ton="bleu">Identifiée par la plaque</Pastille>
          ) : origine === "carte_grise" ? (
            <Pastille ton="bleu">Lue sur la carte grise</Pastille>
          ) : mode === "manuel" ? (
            <Pastille>Saisie à la main</Pastille>
          ) : null}
        </div>
        {CHAMPS_AFFICHES.map((c, i) => (
          <LigneChamp key={c.cle} cle={c.cle} libelle={c.libelle} index={i} />
        ))}
        {lecture === "erreur" ? <AlerteErreur erreur={erreurLecture} className="mt-4" surReessayer={() => void photoCarteGrise()} /> : null}

        <AnimatePresence>
          {pret ? (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5">
              {client ? (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-ligne bg-carte-2 px-3 py-2.5 text-sm">
                  <UserRound className="size-4 text-doux" />
                  <span className="text-doux">Client :</span>
                  <span className="font-semibold">{nomClient(client)}</span>
                </div>
              ) : null}
              {lecture === "fini" && mode !== "manuel" ? <p className="mb-3 text-xs text-pale">Une valeur à corriger ? Touche-la pour la modifier.</p> : null}
              <div className="flex flex-wrap gap-2">
                <Bouton variante="primaire" taille="lg" className="flex-1" disabled={!peutContinuer} onClick={() => definir({ etape: "piece" })}>
                  Continuer <ArrowRight />
                </Bouton>
                <Bouton taille="lg" onClick={() => choisirMode("choix")}>
                  Changer
                </Bouton>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export function EtapeVehicule() {
  const mode = usePieces((s) => s.mode);
  const lecture = usePieces((s) => s.lecture);
  if (mode === "choix") return <Choix />;
  if (mode === "plaque" && lecture === "inactif") return <SaisiePlaque />;
  return <Lecture />;
}

// ------------------------------------------------------------------ résumé (étapes suivantes)

export function ResumeVehicule({ compact }: { compact?: boolean }) {
  const { champs, vehiculeId, definir, etape } = usePieces();
  const vehicules = useDonnees((s) => s.vehicules);
  const clients = useDonnees((s) => s.clients);
  const connu = vehicules.find((v) => v.id === vehiculeId) ?? null;
  const client = connu ? clients.find((c) => c.id === connu.client_id) : null;
  const marque = champs.marque?.valeur ?? connu?.marque ?? "";
  const modele = champs.modele?.valeur ?? connu?.modele ?? "";
  const plaque = champs.immatriculation?.valeur ?? connu?.immatriculation ?? null;

  return (
    <motion.div layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="carte flex items-center gap-3 p-3 pr-4 sm:gap-4">
      <div className="grid h-14 w-[92px] shrink-0 place-items-center rounded-xl bg-gradient-to-b from-carte-3 to-carte-2 sm:w-[110px]">
        <Silhouette carrosserie={connu?.carrosserie ?? devinerCarrosserie(modele, champs.version?.valeur)} couleur={connu?.couleur_hex ?? "#8E9499"} className="w-[84px] sm:w-[100px]" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15.5px] font-bold">{casseNom(`${marque} ${modele}`)}</div>
        <div className="truncate text-[13px] text-doux">{[champs.motorisation?.valeur ?? connu?.motorisation, client ? nomClient(client) : null].filter(Boolean).join(" · ")}</div>
        {plaque && !compact ? <Plaque numero={plaque} departement={connu?.departement} taille="sm" className="mt-1.5" /> : null}
      </div>
      {etape !== "recherche" ? (
        <Bouton variante="fantome" taille="sm" onClick={() => definir({ etape: "vehicule" })}>
          Modifier
        </Bouton>
      ) : null}
    </motion.div>
  );
}
