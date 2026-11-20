// Les offres trouvées, de la moins chère à la plus chère (port compris), avec l'économie par rapport au neuf.

import { motion, type Variants } from "framer-motion";
import { BadgeCheck, CircleAlert, ExternalLink, FileText, Minus, PackageOpen, Plus, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import type { Offre, ResultatRecherche } from "@shared/types.ts";
import { Bouton } from "@/components/ui/bouton";
import { Pastille, Vide } from "@/components/ui/divers";
import { Compteur } from "@/components/anim/anim";
import { IconeSite, PhotoOffre } from "@/components/communs";
import { euro, heure, heures } from "@/lib/format";
import { cn } from "@/lib/utils";
import { modeDemo } from "@/lib/api";
import { toast } from "sonner";
import { usePieces } from "./etat";

const chute: Variants = {
  cache: { opacity: 0, y: -46, scale: 0.94 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 17, mass: 0.9 } },
};

function Economie({ res }: { res: ResultatRecherche }) {
  const meilleure = res.offres[0] ?? null;
  const neuf = res.neuf;
  const economie = neuf && meilleure ? neuf.total - meilleure.total : null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
      className={cn("economie-carte carte relative overflow-hidden p-5 sm:p-6", economie && economie > 0 ? "lueur-verte" : "")}
    >
      <div className="halo pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-vert/15 blur-3xl" />
      <div className="relative">
        {economie !== null && economie > 0 ? (
          <>
            <div className="text-[15px] font-semibold text-vert-texte">Économie par rapport au neuf</div>
            <div className="chiffre-economie mt-1 text-[52px] font-black leading-none tracking-tight text-texte sm:text-[64px]">
              <Compteur valeur={economie} duree={1.5} delai={0.25} />
            </div>
            <div className="mt-1.5 text-sm text-doux">soit {Math.round((economie / neuf!.total) * 100)} % de moins pour votre client, pièce et port compris</div>
          </>
        ) : economie !== null ? (
          <>
            <div className="text-[15px] font-semibold text-doux">Comparaison avec le neuf</div>
            <div className="mt-1 text-xl font-bold">Ici, l'occasion n'est pas moins chère que le neuf.</div>
          </>
        ) : (
          <>
            <div className="text-[15px] font-semibold text-doux">Prix du neuf</div>
            <div className="mt-1 text-lg font-bold">Pas de prix neuf fiable trouvé en ligne pour comparer.</div>
          </>
        )}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-ligne bg-texte/[0.04] p-3">
            <div className="text-xs font-medium text-doux">Pièce neuve</div>
            <div className="mt-0.5 text-lg font-bold tabular">{neuf ? euro(neuf.total) : "—"}</div>
            {neuf ? (
              <a href={modeDemo ? undefined : neuf.url} target="_blank" rel="noopener noreferrer" className="mt-0.5 block truncate text-[11.5px] text-pale hover:text-doux">
                vu à {heure(neuf.vu_a)} sur {neuf.site}
              </a>
            ) : null}
          </div>
          <div className="rounded-2xl border border-vert/30 bg-vert/[0.06] p-3">
            <div className="text-xs font-medium text-vert-texte">Occasion la moins chère</div>
            <div className="mt-0.5 text-lg font-bold tabular">{meilleure ? euro(meilleure.total) : "—"}</div>
            {meilleure ? (
              <div className="mt-0.5 truncate text-[11.5px] text-pale">
                vu à {heure(meilleure.vu_a)} sur {meilleure.site}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function CarteOffre({ offre, rang, choisie, surChoisir }: { offre: Offre; rang: number; choisie: boolean; surChoisir: () => void }) {
  const sure = offre.compatibilite === "sure";
  return (
    <motion.div
      variants={chute}
      layout
      onClick={surChoisir}
      role="radio"
      aria-checked={choisie}
      tabIndex={0}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && surChoisir()}
      className={cn(
        "carte relative cursor-pointer p-3.5 transition-shadow sm:p-4",
        choisie ? "ring-2 ring-bleu/80 shadow-[0_10px_40px_-12px_var(--ombre-accent)]" : "hover:border-ligne-2",
      )}
    >
      <div className="flex gap-3">
        <PhotoOffre src={offre.photo} className="size-[68px] sm:size-[88px]" />
        <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <IconeSite site={offre.site} className="size-6 rounded-md [&_img]:size-4" />
              <span className="truncate text-[13px] font-semibold text-doux">{offre.site}</span>
            </div>
            {rang === 0 ? (
              <Pastille ton="vert" className="mt-1.5">
                Le moins cher
              </Pastille>
            ) : null}
          </div>
          <div className="shrink-0 text-right">
            <div className="text-[22px] font-extrabold leading-tight tabular sm:text-[24px]">{euro(offre.total)}</div>
            <div className="text-[11.5px] text-doux">
              {offre.port === null ? "port non indiqué" : offre.port === 0 ? "port offert" : `dont ${euro(offre.port)} de port`}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-2.5 line-clamp-2 text-[14.5px] font-semibold leading-snug">{offre.titre}</div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Pastille>{offre.etat}</Pastille>
        {offre.garantie ? (
          <Pastille ton="bleu">
            <ShieldCheck className="size-3" /> {offre.garantie}
          </Pastille>
        ) : null}
        {offre.delai ? (
          <Pastille>
            <Truck className="size-3" /> {offre.delai}
          </Pastille>
        ) : null}
      </div>

      <div className={cn("mt-3 flex items-start gap-2 rounded-xl px-3 py-2 text-[13px]", sure ? "bg-vert/[0.08] text-vert-texte" : "bg-ambre/[0.08] text-ambre-texte")}>
        {sure ? <BadgeCheck className="mt-px size-4 shrink-0" /> : <CircleAlert className="mt-px size-4 shrink-0" />}
        <span>
          <span className="font-semibold">{sure ? "Compatibilité sûre" : "À vérifier"}</span>
          <span className="text-texte/75"> — {offre.raison_compatibilite}</span>
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-[11.5px] text-pale">
          Vu à {heure(offre.vu_a)} sur {offre.site}
          {offre.prix_verifie ? <span className="text-vert-texte"> · prix vérifié sur la page</span> : null}
          {offre.reference ? ` · réf. ${offre.reference}` : ""}
        </span>
        {modeDemo ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              surChoisir();
              toast.success("Offre choisie pour le devis", { description: `${offre.site} · ${euro(offre.total)} port compris` });
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-ligne-2 px-2.5 py-1.5 text-[12.5px] font-semibold text-texte transition-colors hover:bg-carte-3"
          >
            Voir l'offre <ExternalLink className="size-3.5" />
          </button>
        ) : (
          <a
            href={offre.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-ligne-2 px-2.5 py-1.5 text-[12.5px] font-semibold text-texte transition-colors hover:bg-carte-3"
          >
            Voir l'offre <ExternalLink className="size-3.5" />
          </a>
        )}
      </div>
      <span
        className={cn(
          "absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-full border-2 transition-all",
          choisie ? "border-fond bg-bleu text-sur-accent" : "border-transparent bg-transparent",
        )}
      >
        {choisie ? <svg viewBox="0 0 12 12" className="size-3"><path d="M2.5 6.2l2.2 2.2 4.8-4.9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg> : null}
      </span>
    </motion.div>
  );
}

export function EtapeOffres() {
  const res = usePieces((s) => s.recherche.resultat);
  const choix = usePieces((s) => s.choix);
  const mo = usePieces((s) => s.mo);
  const definir = usePieces((s) => s.definir);
  const lancerRecherche = usePieces((s) => s.lancerRecherche);
  if (!res) return null;

  return (
    <div className="space-y-4">
      <Economie res={res} />

      <div className="flex flex-wrap items-end justify-between gap-x-2 gap-y-0.5 px-1 pt-1">
        <h3 className="text-[17px] font-bold">
          {res.offres.length} offre{res.offres.length > 1 ? "s" : ""} d'occasion
        </h3>
        <span className="text-xs text-pale">de la moins chère à la plus chère, port compris</span>
      </div>

      {res.offres.length === 0 ? (
        <div className="carte">
          <Vide
            icone={<PackageOpen />}
            titre="Aucune offre fiable trouvée"
            texte="L'IA n'a trouvé aucune annonce vérifiable pour cette pièce. Précise la pièce (côté, option) ou relance."
            action={
              <Bouton onClick={() => void lancerRecherche()}>
                <RotateCcw /> Relancer
              </Bouton>
            }
          />
        </div>
      ) : (
        <motion.div
          className="space-y-3"
          initial="cache"
          animate="visible"
          variants={{ cache: {}, visible: { transition: { staggerChildren: 0.11, delayChildren: 0.45 } } }}
          role="radiogroup"
          aria-label="Offre choisie pour le devis"
        >
          {res.offres.map((o, i) => (
            <CarteOffre key={o.id} offre={o} rang={i} choisie={choix === o.id} surChoisir={() => definir({ choix: o.id })} />
          ))}
        </motion.div>
      )}

      <div className="carte space-y-1.5 p-4 text-[13px] text-doux">
        <p>
          <span className="font-semibold text-texte">Transparence :</span> {res.sources.length} sites consultés, {res.requetes.length} recherches. Chaque offre vient d'une page
          réellement vue pendant la recherche ; le lien a été vérifié.
          {res.rejetees > 0 ? ` ${res.rejetees} offre${res.rejetees > 1 ? "s" : ""} écartée${res.rejetees > 1 ? "s" : ""} (lien introuvable ou non vérifiable).` : ""}
        </p>
        {res.remarque ? (
          <p>
            <span className="font-semibold text-texte">Conseil :</span> {res.remarque}
          </p>
        ) : null}
      </div>

      {res.offres.length > 0 ? (
        <div className="bas-sur sticky bottom-[var(--bas-mobile,0px)] z-20 -mx-4 border-t border-ligne bg-fond/85 px-4 pt-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:rounded-2xl lg:border lg:bg-carte lg:p-4">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-doux">Main-d'œuvre</div>
              <div className="mt-1 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => definir({ mo: Math.max(0.1, Math.round((mo - 0.1) * 10) / 10) })}
                  className="grid size-8 place-items-center rounded-lg border border-ligne-2 bg-carte-2 text-doux hover:text-texte"
                  aria-label="Moins de main-d'œuvre"
                >
                  <Minus className="size-4" />
                </button>
                <span className="w-[68px] text-center text-[15px] font-bold tabular">{heures(mo)}</span>
                <button
                  type="button"
                  onClick={() => definir({ mo: Math.round((mo + 0.1) * 10) / 10 })}
                  className="grid size-8 place-items-center rounded-lg border border-ligne-2 bg-carte-2 text-doux hover:text-texte"
                  aria-label="Plus de main-d'œuvre"
                >
                  <Plus className="size-4" />
                </button>
              </div>
            </div>
            <Bouton variante="primaire" taille="lg" className="px-6" disabled={!choix} onClick={() => definir({ devisOuvert: true })}>
              <FileText /> Faire le devis
            </Bouton>
          </div>
          {res.mo_justification ? <p className="mt-1.5 line-clamp-1 text-[11.5px] text-pale">Temps estimé par l'IA : {res.mo_justification}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
