# Procédure de mise à jour quotidienne des pronos

Fichier lu par la tâche programmée chaque matin (vers 8h, heure de Paris).
Objectif : le site https://adamadoumbia-pro.github.io/projet-compte-insta/ affiche chaque matin
les résultats de la veille et les pronos du jour, sans intervention.

## Où sont les données

- `docs/pronos.json` : seule source de données du site. Ne modifie pas `docs/index.html` pendant une mise à jour.
- GitHub Pages publie la branche **`claude/eager-ramanujan-8dhrls`**, dossier `/docs`.
  Le propriétaire du dépôt a explicitement demandé que les mises à jour soient poussées sur cette branche :
  c'est la seule qui met le site en ligne.

## Étape 1 : saisir les résultats

Pour chaque prono `"statut": "en_attente"` dont le match est terminé (date + environ 3 h dépassée) :
1. Cherche le score final sur le web (au moins une source fiable : site de la ligue, ESPN, BBC, L'Équipe…).
2. Mets le statut :
   - `gagne`, `perdu` ou `rembourse` (match annulé ou handicap tombé pile) ;
   - `demi_gagne` ou `demi_perdu` pour les handicaps asiatiques en quart de but (-0,25, -0,75, -1,25, -1,75…) ;
   - combiné : `gagne` seulement si toutes les sélections passent.
3. Ajoute un champ `"resultat"` avec le score final, par exemple `"resultat": "2-0"` ou `"resultat": "Celtics 112-104"`.
4. Si le score est introuvable ou incertain, laisse `en_attente`. N'invente jamais un résultat.
5. Un match reporté : laisse `en_attente` si la nouvelle date est proche, sinon passe en `rembourse`.

## Étape 2 : publier les pronos du jour

Périmètre, et rien d'autre :
- **Foot** : Premier League, Liga, Serie A, Bundesliga, Ligue 1, plus la Ligue des champions et la Ligue Europa
  quand il y a des matchs. Analyse **tous** les matchs du jour de ces compétitions qui n'ont pas encore commencé.
- **NBA** et **NHL** uniquement : pas d'autre ligue de basket ou de hockey. Les matchs de la nuit suivante, à l'heure de Paris.

Pour chaque match :
1. Recherche des infos récentes : forme, blessés et absents, cotes du jour, arbitre, statistiques de corners et de cartons.
2. Choisis **un pari principal** :
   - le marché qui a le plus de valeur, pas forcément le vainqueur ;
   - si rien ne ressort, mets `"mise": 0` et le pari `"Pas de pari conseillé"`, en gardant l'analyse.
3. Remplis :
   - `cote` : cote décimale, à convertir si la source est en américain ou en fractionnel ;
   - `coteMini` : environ 5 % sous la cote ;
   - `confiance` : de 1 à 5 ;
   - `mise` : de 0,5 à 2 (en % de bankroll), 3 au maximum et jamais plus ;
   - `analyse` : 2 ou 3 phrases concrètes, en français, avec des faits.
4. **Foot uniquement**, ajoute un objet `fiche` :
   ```json
   "fiche": {
     "score": "2-1", "scoresAlt": ["1-1", "2-0"],
     "buts": { "attendus": "2,6", "plus25": 52, "btts": 55 },
     "corners": { "attendus": "9 à 10", "info": "fait chiffré" },
     "cartons": { "attendus": "4", "info": "arbitre et moyenne si connus" },
     "buteurs": "seulement si un joueur est confirmé titulaire et en forme",
     "autres": ["Plus de 2,5 buts (~1.70)"]
   }
   ```
   Ne mets `buteurs` que si une source récente le confirme. Sinon, omets le champ : pas de noms inventés.
5. Optionnel : un combiné de 2 ou 3 favoris solides, `"sport": "combine"`, mise de 1 au maximum.
6. Une cote estimée, et non relevée chez un bookmaker, doit être signalée par « Cote estimée » dans l'analyse.

Format d'un prono :
```json
{ "id": "AAAA-MM-JJ-abr-abr", "date": "2026-12-26T13:30:00+01:00", "sport": "foot|nba|nhl|combine",
  "competition": "Premier League", "match": "Domicile – Extérieur", "pari": "…", "cote": 1.85,
  "coteMini": 1.75, "confiance": 3, "mise": 1, "analyse": "…", "statut": "en_attente", "fiche": { … } }
```
- `id` unique, `date` à l'heure de Paris avec le bon décalage : `+01:00` en hiver, `+02:00` en été.
- Les heures américaines (ET) se convertissent en ajoutant 6 h. Un match à 19h ET se joue à 01h00 à Paris, le lendemain.

## Étape 3 : en-tête et ménage

- `maj` : date et heure actuelles (heure de Paris).
- `note` : une phrase utile du jour, par exemple « Boxing Day : 10 matchs de Premier League » ou « Trêve en Ligue 1 ».
  Garde le rappel de vérifier les cotes.
- Garde tout l'historique : le bilan du site en dépend. Ne supprime jamais un prono terminé.
- Les pronos `en_attente` de plus de 3 jours sans résultat trouvable passent en `rembourse`, avec `"resultat": "introuvable"`.

## Étape 4 : vérifier et publier

1. Vérifie que le JSON est valide : `python3 -c "import json;json.load(open('docs/pronos.json'))"`.
2. Commit : `Pronos : mise à jour du JJ/MM (résultats + N nouveaux pronos)`.
3. Pousse sur la branche `claude/eager-ramanujan-8dhrls` :
   - fais d'abord `git fetch origin claude/eager-ramanujan-8dhrls` puis `git merge` si la branche distante a avancé ;
   - ne force jamais le push.
4. Attends 1 à 2 minutes, puis vérifie que https://adamadoumbia-pro.github.io/projet-compte-insta/pronos.json contient la nouvelle valeur de `maj`.

## Règles permanentes

- Rester honnête : aucun pari n'est sûr, pas de promesse de gains, pas de « 100 % sûr ».
- Mises raisonnables : pas plus de 3 % par pari.
- Si une recherche ne donne rien de fiable sur un match, mieux vaut `"mise": 0` qu'un pari inventé.
- Fin du résumé de la tâche : nombre de résultats saisis (gagnés / perdus), nombre de nouveaux pronos,
  bilan cumulé, et ce qui n'a pas pu être vérifié.
