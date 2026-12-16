// Server-safe constants (no 'use client'): imported by the root layout.
export const PREFS_KEY = 'bible.prefs.v1';

/** Runs before paint (inlined in <head>) so a dark-mode reader never sees a white flash. */
export const NO_FLASH = `try{var p=JSON.parse(localStorage.getItem('${PREFS_KEY}')||'{}');var h=document.documentElement;h.dataset.theme=p.theme||'system';h.style.setProperty('--fs',(p.textSize||20)+'px');if(p.uiLang)h.lang=p.uiLang}catch(e){}`;
