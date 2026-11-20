// Panneau responsive : tiroir qui monte du bas sur téléphone (vaul), fenêtre centrée sur ordinateur.

import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Dialog } from "radix-ui";
import { Drawer } from "vaul";
import { X } from "lucide-react";
import { useEstTablette } from "@/lib/hooks";
import { cn } from "@/lib/utils";

interface Props {
  ouvert: boolean;
  surFermer: () => void;
  titre: ReactNode;
  sousTitre?: ReactNode;
  children: ReactNode;
  pied?: ReactNode;
  large?: boolean;
}

export function Feuille({ ouvert, surFermer, titre, sousTitre, children, pied, large }: Props) {
  const grand = useEstTablette();

  if (!grand) {
    return (
      <Drawer.Root open={ouvert} onOpenChange={(o) => !o && surFermer()} repositionInputs={false}>
        <Drawer.Portal>
          <Drawer.Overlay className="feuille-voile fixed inset-0 z-50 bg-voile/60 backdrop-blur-[2px]" />
          <Drawer.Content className="feuille fixed inset-x-0 bottom-0 z-50 flex max-h-[94dvh] flex-col rounded-t-[var(--rayon-feuille,28px)] border-t border-ligne-2 bg-carte outline-none">
            <div className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-ligne-2" />
            <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-3">
              <div className="min-w-0">
                <Drawer.Title className="feuille-titre text-lg font-bold tracking-tight">{titre}</Drawer.Title>
                {sousTitre ? <Drawer.Description className="mt-0.5 text-sm text-doux">{sousTitre}</Drawer.Description> : <Drawer.Description className="sr-only">Détails</Drawer.Description>}
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4 scrollbar-fine">{children}</div>
            {pied ? <div className="bas-sur border-t border-ligne bg-carte px-5 pt-3">{pied}</div> : <div className="bas-sur" />}
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    );
  }

  return (
    <Dialog.Root open={ouvert} onOpenChange={(o) => !o && surFermer()}>
      <AnimatePresence>
        {ouvert ? (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="feuille-voile fixed inset-0 z-50 bg-voile/60 backdrop-blur-[3px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </Dialog.Overlay>
            <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-4">
            <Dialog.Content asChild forceMount>
              <motion.div
                className={cn(
                  "feuille pointer-events-auto flex max-h-[88dvh] w-full flex-col rounded-3xl border border-ligne-2 bg-carte shadow-2xl outline-none",
                  large ? "max-w-4xl" : "max-w-xl",
                )}
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 8 }}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              >
                <div className="flex items-start justify-between gap-3 px-6 pb-3 pt-5">
                  <div className="min-w-0">
                    <Dialog.Title className="feuille-titre text-lg font-bold tracking-tight">{titre}</Dialog.Title>
                    {sousTitre ? <Dialog.Description className="mt-0.5 text-sm text-doux">{sousTitre}</Dialog.Description> : <Dialog.Description className="sr-only">Détails</Dialog.Description>}
                  </div>
                  <Dialog.Close className="grid size-9 place-items-center rounded-xl text-doux transition-colors hover:bg-carte-3 hover:text-texte" aria-label="Fermer">
                    <X className="size-5" />
                  </Dialog.Close>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5 scrollbar-fine">{children}</div>
                {pied ? <div className="rounded-b-3xl border-t border-ligne bg-carte px-6 py-4">{pied}</div> : null}
              </motion.div>
            </Dialog.Content>
            </div>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}
