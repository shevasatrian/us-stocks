"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShortcutsModal } from "./ShortcutsModal";

function isEditable(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (el.isContentEditable) return true;
  return false;
}

export function KeyboardShortcuts() {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    let prevKey: string | null = null;
    let prevAt = 0;
    const onKey = (e: KeyboardEvent) => {
      if (isEditable(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const k = e.key;

      // "?" → shortcuts modal
      if (k === "?") {
        e.preventDefault();
        setModalOpen(true);
        return;
      }

      // "/" → focus the global search input in the nav
      if (k === "/") {
        const input = document.querySelector<HTMLInputElement>(
          'header input[type="text"]',
        );
        if (input) {
          e.preventDefault();
          input.focus();
        }
        return;
      }

      // "g <x>" navigation chord (must press within 1s of "g")
      if (prevKey === "g" && Date.now() - prevAt < 1000) {
        prevKey = null;
        const map: Record<string, string> = {
          h: "/",
          s: "/screener",
          c: "/chat",
          j: "/journal",
        };
        const dest = map[k.toLowerCase()];
        if (dest) {
          e.preventDefault();
          router.push(dest);
        }
        return;
      }
      if (k.toLowerCase() === "g") {
        prevKey = "g";
        prevAt = Date.now();
        return;
      }
      prevKey = null;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return <ShortcutsModal open={modalOpen} onClose={() => setModalOpen(false)} />;
}
