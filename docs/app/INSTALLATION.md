# Prono Commu : mise en route

L'appli tourne déjà en **mode démo** : https://adamadoumbia-pro.github.io/projet-compte-insta/app/
En mode démo, chaque téléphone garde ses propres comptes et messages : les membres ne se voient pas entre eux.
Pour une vraie communauté, il faut brancher une base de données (gratuite pour démarrer).

## Passer en vrais comptes partagés (environ 10 minutes)

1. Crée un compte sur **supabase.com**, puis clique sur **New project**.
   Nom : `prono-commu`, région : **West EU (Paris)**. Choisis un mot de passe de base de données et garde-le pour toi.
2. Dans le projet, ouvre **SQL Editor** → **New query**. Colle tout le contenu du fichier `schema.sql`, puis clique sur **Run**.
3. Ouvre **Authentication** → **Sign In / Providers** → **Email** : laisse « Confirm email » activé, pour que chaque compte vérifie son adresse.
4. Ouvre **Project Settings** → **API** et copie deux valeurs :
   - **Project URL**
   - **anon public** key (la clé « anon », jamais la clé « service_role »)
5. Envoie-moi ces deux valeurs : je les mets dans `config.js` et l'appli passe en mode réel.
   La clé « anon » est faite pour être publique : la sécurité vient des règles de `schema.sql`
   (chacun ne peut écrire que pour son propre compte).
6. Dans **Authentication** → **URL Configuration**, mets comme **Site URL** :
   `https://adamadoumbia-pro.github.io/projet-compte-insta/app/`

## Ce que fait la version 1

- **Comptes** : inscription par e-mail et mot de passe, pseudo unique, case « j'ai 18 ans ou plus » obligatoire.
- **Pronos** : publiés uniquement **avant** le début du match, puis verrouillés (pas de modification possible).
  Le membre indique le résultat après le match. Tout est contrôlé dans la base de données, pas seulement dans l'appli.
- **Classement** : bénéfice en unités, ROI et taux de réussite.
- **Échanges** : commentaires sous chaque prono et un salon de discussion général.

## Limites à connaître (prochaines étapes)

- **Résultats déclarés par les membres** : quelqu'un peut mentir sur un résultat.
  Prochaine étape : validation automatique avec une API de résultats sportifs, ou par un modérateur.
- **Pas encore de messages privés, de signalement ni de modération.** Indispensable avant d'ouvrir au grand public.
- **Le salon se rafraîchit toutes les 5 secondes.** On pourra passer au temps réel de Supabase.

## Monétisation : options et règles en France

Les paris sportifs sont encadrés en France par l'**ANJ** (Autorité nationale des jeux).
Les points ci-dessous sont des repères, pas un avis juridique :
**fais valider ton modèle par un juriste avant d'encaisser de l'argent.**

| Option | Comment | Points de vigilance |
|---|---|---|
| **Abonnement premium** | Paiement par Stripe : accès aux pronos des meilleurs membres, stats avancées, alertes. | Ne jamais promettre de gains garantis (sinon pratique commerciale trompeuse). Afficher le vrai historique (ROI, pertes comprises). Mentions légales et conditions de vente. Déclarer les revenus (micro-entreprise). |
| **Affiliation bookmakers** | Commission quand un membre s'inscrit chez un bookmaker via ton lien. | Uniquement des opérateurs **agréés par l'ANJ**. La publicité pour les jeux d'argent est strictement encadrée : message de mise en garde obligatoire, interdiction de viser les mineurs. La loi de 2023 sur les influenceurs limite fortement la promotion des paris sur les réseaux sociaux. |
| **Publicité** | Bannières (Google AdSense, etc.). | Rapporte peu tant que le trafic est faible. Certaines régies refusent les sites de paris. |

**Ordre conseillé :** 1) faire grandir la communauté gratuitement ; 2) ajouter le premium quand les pronos
ont un historique solide et vérifiable ; 3) l'affiliation seulement après vérification juridique.

## Jeu responsable (obligatoire de fait)

- Interdit aux mineurs (case à cocher à l'inscription, déjà en place).
- Message de prévention et numéro **Joueurs Info Service : 09 74 75 13 13** (déjà affiché dans l'onglet Profil).
