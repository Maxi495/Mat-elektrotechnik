/**
 * Countdown zum Start am 1. Januar 2027, 0:00 Uhr deutscher Zeit.
 *
 * proxy.ts zeigt diese Seite bis dahin auf der eigenen Domain. Die Uhr des Servers entscheidet, danach ist die
 * Website ohne neue Veröffentlichung offen. Impressum und Datenschutz bleiben erreichbar.
 * Die Vercel-Adressen (*.vercel.app) zeigen immer die Website, dort lassen sich die Formulare weiter testen.
 *
 * Nach dem Start können proxy.ts, lib/neujahr.ts und public/neujahr/ in beiden Apps gelöscht werden.
 */
const START = Date.UTC(2026, 11, 31, 23, 0, 0);

/** Nur zum Testen am eigenen Rechner: NEUJAHR_TEST=<Zeitpunkt in Millisekunden>. Auf Vercel ohne Wirkung. */
const probe = process.env.VERCEL ? 0 : Number(process.env.NEUJAHR_TEST ?? 0);
const start = probe || START;

const OFFEN = ["/impressum", "/datenschutz"];

export function countdownZeigen(host: string, pfad: string): boolean {
  if (Date.now() >= start) return false;
  if (OFFEN.includes(pfad.replace(/\/$/, ""))) return false;
  return probe > 0 || /(^|\.)(mat-elektrotechnik|mat-karriere)\.de$/.test(host.split(":")[0].toLowerCase());
}

export function countdownAntwort(texte: { titel: string; zeile: string }): Response {
  const jetzt = Date.now();
  return new Response(seite(texte, start - jetzt), {
    // 503 mit Retry-After: Google wartet und behält die bekannten Adressen, statt den Countdown aufzunehmen.
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Retry-After": String(Math.max(1, Math.ceil((start - jetzt) / 1000))),
    },
  });
}

const ziffernpaar = '<span class="z"></span><span class="z"></span>';

const seite = ({ titel, zeile }: { titel: string; zeile: string }, rest: number) => `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#FFFFFF">
<title>${titel}</title>
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="preload" href="/neujahr/bricolage.woff2" as="font" type="font/woff2" crossorigin>
<style>
@font-face{font-family:Bricolage;src:url(/neujahr/bricolage.woff2) format("woff2");font-weight:200 800;font-stretch:75% 100%;font-display:swap}
*{box-sizing:border-box;margin:0}
body{min-height:100vh;min-height:100dvh;display:grid;grid-template-rows:auto 1fr auto;justify-items:center;padding:clamp(24px,4vh,48px) 20px;background:#fff;color:#15181D;font-family:Bricolage,system-ui,sans-serif;text-align:center}
.logo{display:block;width:clamp(88px,9vw,128px);height:auto}
main{align-self:center;width:100%;padding:32px 0}
.uhr{display:flex;justify-content:center;font-size:min(21.5vw,46vh);font-weight:700;line-height:1;letter-spacing:0}
.z{display:inline-block;width:.62em;text-align:center}
.p{display:inline-block;width:.27em;text-align:center;color:#D70036;transform:translateY(-.07em)}
.neu{animation:rein .28s cubic-bezier(.2,.8,.2,1)}
@keyframes rein{from{transform:translateY(-.09em);opacity:.25}}
h1{margin-top:clamp(20px,4vh,44px);font-size:clamp(1.375rem,2.6vw,2.25rem);font-weight:600;line-height:1.2;text-wrap:balance}
footer{display:flex;flex-wrap:wrap;justify-content:center;column-gap:clamp(14px,4vw,28px);font-size:1rem}
footer a{display:inline-flex;align-items:center;min-height:44px;color:#3D3D3D;text-decoration:none}
footer a:hover{color:#D70036;text-decoration:underline;text-underline-offset:4px}
a:focus-visible{outline:2px solid #D70036;outline-offset:4px}
@media (prefers-reduced-motion:reduce){.neu{animation:none}}
</style>
</head>
<body>
<img class="logo" src="/logo-mat.svg" width="1184" height="619" alt="Mat-Elektrotechnik">
<main>
<div class="uhr" role="timer" aria-label="Countdown bis 1. Januar 2027, 0:00 Uhr">${[ziffernpaar, ziffernpaar, ziffernpaar].join('<span class="p">:</span>')}</div>
<h1 id="zeile">${zeile}</h1>
</main>
<footer><a href="tel:+498923750352">089 23750352</a><a href="/impressum">Impressum</a><a href="/datenschutz">Datenschutz</a></footer>
<script>
(function(){
  // Restzeit kommt vom Server, eine falsch gestellte Uhr am Gerät stört deshalb nicht.
  var ende=Date.now()+${rest},felder=document.querySelectorAll(".z"),fertig=false,wecker;
  function zeigen(){
    clearTimeout(wecker);
    var s=Math.max(0,Math.ceil((ende-Date.now())/1000));
    var t=[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(function(n){return String(n).padStart(2,"0")}).join("");
    for(var i=0;i<felder.length;i++){
      if(felder[i].textContent===t[i])continue;
      var erst=felder[i].textContent==="";
      felder[i].textContent=t[i];
      if(!erst){felder[i].classList.remove("neu");void felder[i].offsetWidth;felder[i].classList.add("neu")}
    }
    if(s===0&&!fertig){
      fertig=true;
      document.getElementById("zeile").textContent="Frohes neues Jahr!";
      setTimeout(function(){location.reload()},2500);
      return;
    }
    if(!fertig)wecker=setTimeout(zeigen,((ende-Date.now())%1000+1000)%1000+15);
  }
  zeigen();
  document.addEventListener("visibilitychange",function(){if(!document.hidden&&!fertig)zeigen()});
})();
</script>
</body>
</html>`;
