// Conversation affichée comme sur un vrai téléphone (bulles, photo, statut d'envoi).

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, Phone, ShieldCheck } from "lucide-react";
import type { Message } from "@shared/types.ts";
import { Points } from "@/components/anim/anim";
import { heure } from "@/lib/format";
import { cn } from "@/lib/utils";

export function CadreTelephone({ nom, sousTitre, children, className }: { nom: string; sousTitre?: string; children: ReactNode; className?: string }) {
  const initiales = nom
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div className={cn("mx-auto w-full max-w-[360px] rounded-[38px] border border-white/10 bg-[#1b1d22] p-[7px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]", className)}>
      <div className="relative overflow-hidden rounded-[32px] bg-black">
        <div className="absolute left-1/2 top-2 z-10 h-[22px] w-[92px] -translate-x-1/2 rounded-full bg-[#0b0b0d]" />
        <div className="border-b border-white/[0.07] bg-[#111214]/95 px-3 pb-2.5 pt-9 backdrop-blur">
          <div className="flex items-center justify-between">
            <ChevronLeft className="size-5 text-[#0A84FF]" />
            <div className="flex flex-col items-center">
              <div className="grid size-10 place-items-center rounded-full bg-gradient-to-b from-[#a1a1aa] to-[#71717a] text-[15px] font-semibold text-white">{initiales}</div>
              <div className="mt-1 text-[12px] font-medium text-white">{nom}</div>
              {sousTitre ? <div className="text-[10.5px] text-white/45">{sousTitre}</div> : null}
            </div>
            <Phone className="size-[18px] text-[#0A84FF]" />
          </div>
        </div>
        <div className="flex min-h-[300px] flex-col gap-1.5 px-3 py-4">{children}</div>
      </div>
    </div>
  );
}

const STATUTS: Record<string, { texte: string; classe: string }> = {
  envoye: { texte: "Envoyé", classe: "text-white/45" },
  a_valider: { texte: "À valider avant envoi", classe: "text-ambre-texte" },
  brouillon: { texte: "Brouillon", classe: "text-white/45" },
  echec: { texte: "Échec de l'envoi", classe: "text-rouge-texte" },
};

export function BulleMessage({ m, apparition = true }: { m: Message; apparition?: boolean }) {
  if (m.canal === "note") {
    return (
      <motion.div initial={apparition ? { opacity: 0, scale: 0.95 } : false} animate={{ opacity: 1, scale: 1 }} className="my-1.5 self-center rounded-full bg-[#2a2111] px-3 py-1.5 text-center text-[11.5px] font-medium text-ambre-texte">
        {m.texte}
      </motion.div>
    );
  }
  const sortant = m.sens === "sortant";
  const statut =
    m.canal === "whatsapp" && m.statut !== "envoye"
      ? { texte: "Préparé pour WhatsApp — à envoyer depuis WhatsApp", classe: "text-white/45" }
      : STATUTS[m.statut] ?? null;
  return (
    <motion.div
      initial={apparition ? { opacity: 0, y: 14, scale: 0.94 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 28 }}
      className={cn("flex max-w-[82%] flex-col gap-1", sortant ? "items-end self-end" : "items-start self-start")}
      style={{ originX: sortant ? 1 : 0, originY: 1 }}
    >
      {m.photo_url ? (
        <div className="overflow-hidden rounded-[18px]">
          <img src={m.photo_url} alt="Photo de la voiture" className="max-h-[220px] w-full object-cover" />
        </div>
      ) : null}
      <div
        className={cn(
          "whitespace-pre-wrap rounded-[20px] px-3.5 py-2 text-[14.5px] leading-snug text-white",
          sortant ? "rounded-br-[6px] bg-[#0A84FF]" : "rounded-bl-[6px] bg-[#26262a]",
        )}
      >
        {m.texte}
      </div>
      <div className={cn("px-1 text-[10.5px]", sortant ? (statut?.classe ?? "text-white/45") : "text-white/45")}>
        {sortant ? (
          <>
            {statut?.texte}
            {m.statut === "envoye" ? ` · SMS${m.fournisseur && m.fournisseur !== "sms" ? ` (${m.fournisseur})` : ""} · ${heure(m.cree_le)}` : ""}
            {m.statut === "echec" && m.erreur ? ` : ${m.erreur}` : ""}
          </>
        ) : (
          <>
            {heure(m.cree_le)}
            {m.saisi_test ? " · saisi pour le test" : ""}
          </>
        )}
      </div>
    </motion.div>
  );
}

/** Bulle en cours d'écriture par l'IA (texte qui s'écrit en direct). */
export function BulleEnCours({ texte, photo }: { texte: string; photo?: string | null }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="flex max-w-[82%] flex-col items-end gap-1 self-end" style={{ originX: 1, originY: 1 }}>
      {photo ? (
        <div className="overflow-hidden rounded-[18px]">
          <img src={photo} alt="" className="max-h-[220px] w-full object-cover" />
        </div>
      ) : null}
      <div className="rounded-[20px] rounded-br-[6px] bg-[#0A84FF] px-3.5 py-2 text-[14.5px] leading-snug text-white">
        {texte ? <span className="curseur whitespace-pre-wrap [&::after]:!bg-white">{texte}</span> : <Points className="py-1.5 text-white/80" />}
      </div>
    </motion.div>
  );
}

export function BulleClientEcrit() {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="self-start rounded-[20px] rounded-bl-[6px] bg-[#26262a] px-4 py-3 text-white/70">
      <Points />
    </motion.div>
  );
}

export function MentionChiffrement() {
  return (
    <div className="mb-1 flex items-center justify-center gap-1 text-[10px] text-white/30">
      <ShieldCheck className="size-3" /> SMS · {new Intl.DateTimeFormat("fr-FR", { weekday: "long", hour: "2-digit", minute: "2-digit" }).format(new Date())}
    </div>
  );
}
