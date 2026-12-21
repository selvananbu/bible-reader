// Server-safe constants (no 'use client'): imported by the root layout.
export const PREFS_KEY = 'bible.prefs.v1';

/** Runs before paint (inlined in <head>) so a dark-mode reader never sees a white flash. */
export const noFlash = (defaultVersion: string) => `try{var p=JSON.parse(localStorage.getItem('${PREFS_KEY}')||'{}');var h=document.documentElement;h.dataset.theme=p.theme||'system';h.style.setProperty('--fs',(p.textSize||20)+'px');if(p.uiLang)h.lang=p.uiLang;if(p.uiLang==='ta'||(p.currentVersion&&p.currentVersion!=='${defaultVersion}'))h.dataset.boot='1';if(p.lastRead)h.dataset.last='1'}catch(e){}try{var hr=new Date().getHours();document.documentElement.dataset.greet=hr>=5&&hr<12?'greetMorning':hr<17&&hr>=12?'greetAfternoon':'greetEvening'}catch(e){}`;
// data-greet: the time of day (as greetingKey in @bible/core), so the verse-of-the-day card has its final colours from the first paint.
// data-boot: the reader's saved language or Bible differs from the pre-built page, so its labels shimmer until the page is running.
// data-last: they have a place to continue reading, so its card's space is kept from the first paint.
