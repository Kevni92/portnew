# Portnew

Historische, globale Handelssimulation im Browser. Startjahr 1650. Ziel: ein spielbarer, serverfähiger Singleplayer-Prototyp mit TypeScript, Three.js und GitHub Pages.

Die verbindlichen Anforderungen und der Entwicklungsprozess werden in `docs/` und `AGENTS.md` gepflegt. Der aktuelle Stand und die nächsten Arbeitspakete stehen in `docs/ROADMAP.md`.

## Lokal starten

Mit der Node.js-Version aus `.node-version`:

```sh
npm ci
npm run dev
```

`npm run check`, `npm test` und `npm run build` prüfen das Projekt. Mit `npm run preview` lässt sich der Produktionsbuild lokal öffnen.

## GitHub Pages

Die aktuelle Weltkarte ist auf [GitHub Pages](https://kevni92.github.io/portnew/) erreichbar.

Für ein neues Repository lässt sich die Veröffentlichung in den [Pages-Einstellungen](https://github.com/Kevni92/portnew/settings/pages) einmalig unter **Build and deployment → Source** mit der Option **GitHub Actions** aktivieren. Der CI-Workflow veröffentlicht erfolgreiche Builds von `main`. Falls der erste Lauf schon vor der Aktivierung fehlgeschlagen ist, den fehlgeschlagenen Deploy-Job in GitHub Actions erneut ausführen.
