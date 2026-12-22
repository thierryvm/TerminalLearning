---
paths:
  - "src/app/components/**"
  - "src/styles/**"
---

# Interface

- Utiliser les composants de `src/app/components/ui/` avant d'en écrire un. N'installer un composant shadcn que pour l'utiliser tout de suite.
- Tout rendu modifié se vérifie aussi en 390 × 844 : `document.documentElement.scrollWidth - clientWidth === 0`. À surveiller : textes longs, `inline-flex`, `whitespace-nowrap`, largeurs fixes, tableaux, longs extraits de code.
- La CSP interdit les styles et scripts en ligne non prévus : vérifier la console de la preview.
- react-markdown : distinguer le code en ligne du bloc par la présence de `className`, pas par `'node' in props`. Garder la balise `<pre>` (accessibilité).
- Ne pas changer le design system sans l'accord de Thierry.
