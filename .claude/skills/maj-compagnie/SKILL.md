---
name: maj-compagnie
description: Mettre à jour d'un coup TOUS les endroits où passent les documents et les garanties d'une compagnie (Avenir Mutuelle, MCCI, Mutuelle Verte, Révoluo / REMA, APICIL, APRIL…) — comparateur Claude, bulletins d'adhésion, mails, page « Je souhaite adhérer », comparateur Santéo (vert), site www.santeo.net, CRM WhatsApp, CRM Santéo, fiches de connaissances — d'abord en essai sur l'année 2027, puis pour tous. À utiliser dès qu'une compagnie change un tableau de garantie, un IPID, une notice, un bulletin, un mandat SEPA, des statuts, un règlement ou une grille, ou quand Fabrice dit « la compagnie a changé… ».
---

# Mise à jour d'une compagnie — tous les endroits, d'un coup

Demande de Fabrice (04/12/2026) : « il faut vraiment mettre tout bien à jour, sinon on risque d'avoir des documents
différents… repérer vraiment tous les endroits, et ensuite les modifier d'un coup » ; « fais un test d'abord sur
l'année 2027… s'il y a un problème, on pourra utiliser 2026 » ; puis « et pas que Avenir Mutuelle, toutes les compagnies,
c'est comme ça ». Écrit d'abord pour Avenir (exemple du 04/12/2026) ; la partie 1 bis donne ce qui change selon la
compagnie. Pour le simple rangement d'un PDF déposé, le skill
`ranger-documents` reste la base ; celui-ci ajoute **l'inventaire complet** et **l'ordre de bascule**.

## 1. L'inventaire — où vivent les documents (vérifié le 04/12/2026, détaillé sur l'exemple Avenir)

### A. Chez nous (`fabcoh/santeo-tarifs`) — la source
| Endroit | Ce qu'il contient | Comment il se met à jour |
|---|---|---|
| `docs/capevo_tg_2026.pdf`, `capevo_tns_tg_2026.pdf`, `capevo_ipid_2026.pdf`, `capevo_notice_2026.pdf`, `capevo_tns_notice_2026.pdf`, `capnr_*`, `talis_*`, `lps_*` | les PDF publics | remplacer sous le même nom |
| `docs/bulletin_avenir_2026.pdf` (salariés), `bulletin_avenir_tns_2026.pdf`, `bulletin_capnr_2026.pdf`, `bulletin_talis_2026.pdf`, `bulletin_lps_2026.pdf` | **bulletin (p. 1-6, les seules à champs) + documentation jointe** (brochure / tableau, IPID, descriptif, exemples, assistance, statuts, règlement) | remplacer **les pages de documentation** derrière la p. 6 (pikepdf, `/usr/local/bin/python3.13`), jamais les p. 1-6 ; recompter les champs |
| `DOCS` dans `src/comparateur.html` (`CAPEVO`, `CAPEVO_TNS`, `CAPNR`, `TALIS`, `LPSH`) | liens du détail, du bas du tableau, de 👁, du mail | nom de fichier changé → ici |
| `src/garanties.json` → `documents` (dérivé de `DOCS`) | lu par **le CRM WhatsApp, le site, `interet.php`, `documents.html`** | se refait seul au build |
| `TAMPONS` (cotisation écrite sur le tableau joint au mail), `DOCPAGE` (page ouverte par 👁) | page + coordonnées du tableau | **à refaire si le tableau change de page** (`pdftotext -bbox-layout` sur les en-têtes ACCÈS…SÉRÉNITÉ, essai de tampon rendu en image) |
| `DOSSIER` dans `fillAdh` | bulletin choisi (TNS si régime TNS) | nom changé → ici |
| `F` / `EX` / `LIMITES` / `INFO` | valeurs des garanties | seulement si une garantie change (skill `regle-de-tarif`) |
| `src/tarifs_all.json` (`CAPEVO`, `CAPNR`, `TALIS`, `LPSH`, `AN2027`) | grilles | skill `regle-de-tarif` |
| `docs/tg/*.png` (13 images du CRM) | tableau sans tarif | refaites seules par l'Action si une valeur change |
| `docs/connaissances/avenir_capevolution.md` (et `avenir_capnr`, `avenir_talis`, `avenir_lpshospi`) + `tools/garanties_detail.py` → `GARANTIES_TOUTES.md`, `docs/garanties_detail.json` | ce que l'IA du CRM répond | annoter la fiche ; si un chiffre change, corriger le tableau de la fiche puis relancer l'outil |
| `documents.html` | bibliothèque publique | lit `garanties.json`, rien à faire |
| Page de dépôt (artifact `5EWAbsBRP3EhxuFaFpiDc4`) : `APERCU`, `catalogue/etat` | aperçus 👁 | re-téléverser chaque PDF remplacé, mettre à jour `APERCU` |

### B. Nos relais sur capisante.fr (sources dans le bureau `sources-relais/`)
| Relais | Lien avec les documents |
|---|---|
| `santeo-mail.php` | télécharge les PDF de `docs/` (tableau + IPID) pour les **pièces jointes des mails** ; la page lui envoie le tableau **tamponné** → dépend de `TAMPONS` |
| `interet.php` (page « Cette offre m'intéresse » / « Je souhaite adhérer ») | liens « Documents » lus dans `garanties.json` |
| `lien.php` | aucun document |
Un nom de fichier qui ne change pas = rien à redéposer.

### C. Les autres (on ne pousse pas chez eux : on les prévient)
| Qui | Ce qu'il lit | En direct ? | À faire |
|---|---|---|---|
| **CRM WhatsApp** (pilote, `session_01N7V8mUkyervBKuuZAsBHk6`) | `garanties.json` → `documents` (mails comparatifs, `mailComparatifLead`), bulletins publics (`bulletins_offre`), fiches `docs/connaissances/`, images `docs/tg/`, `moteur.js` recopié dans `server/vendor/` | oui, sauf le moteur | carnet + message si un **nom** de fichier change ou si le moteur change |
| **Comparateur Santéo (vert)** (`session_01Q3fRAu3k3KWmhrcvAHchtu`, dépôt `fabcoh/santeo-net`) | icônes TG / IPID du tableau, liens des mails, **bulletins du « bulletin rempli »** : en direct sur `fabcoh.github.io/santeo-tarifs/docs/` ; **mais garanties et tarifs Avenir = sa copie** (`calculs/gdocs/data/gammes/*.json`, base SQLite) et vieux PDF sur `www.santeo.net/files/<gamme>/` (ancien site) | PDF oui ; garanties / tarifs **non** | toujours le prévenir ; si une garantie ou un tarif change, lui donner les valeurs |
| **Site www.santeo.net** (`session_01Q3fRAujCrMRHgYzCmcb6x4`, dépôt `fabcoh/santeo-site`) | `moteur.js`, `tarifs_all.json`, `garanties.json` **recopiés au build** (`maquette/build.py`) | **non** | le prévenir pour qu'il reconstruise ; lui citer les champs changés |
| **CRM Santéo** (mail vitrine, `session_01Q3fRAuahstDzubqEz3iRuX`) | `moteur.js`, `tarifs_all.json`, `garanties.json` relus chaque heure ; bulletins ? (dépôt `santeo-crm-coffre` non lisible d'ici) | oui (1 h) | le prévenir ; lui demander s'il a des copies de PDF |
| GestCom / Universign | reçoivent les bulletins générés | — | rien |

## 1 bis. Ce qui change selon la compagnie

| Compagnie (clés) | PDF dans `docs/` | Bulletin / pièces d'adhésion | Particularités |
|---|---|---|---|
| **Avenir** (`CAPEVO`, `CAPEVO_TNS`, `CAPNR`, `TALIS`, `LPSH`) | `capevo_*`, `capevo_tns_*`, `capnr_*`, `talis_*`, `lps_*` | 5 bulletins avec documentation jointe (voir 1.A) | `DOCS.CAPEVO_TNS` à part ; listes `OPTION CHOISIE LISTE` ; « 1 mois offert » (`offre`) |
| **MCCI** (`MCCINOVA`, `FLEXIA`, `SOLENCIA`) | `mccinova_*`, `flexia_*`, `solencia_*` (tg avec grilles de tarifs, ipid, notice = règlement mutualiste) | **aucun** : adhésion sur l'extranet MCCI (`docs/liens_adhesion.json`) | grilles jointes au tableau : sondage contre `tarifs_all.json` |
| **Mutuelle Verte** (`MV`) | `mv_tg_2026.pdf` (5 formules), **deux IPID** (`mv_ipid_gci100_300`, `mv_ipid_gci500`), **deux notices** assemblées | `bulletin_mv_2026.pdf` (221 champs) + **`sepa_mv_2026.pdf`** refait par nous (16 champs posés sur l'image) | `DOCS.MV` indexé sur la formule ; `dent` / `dentV` (deux taux prothèses) |
| **Révoluo / REMA** (`REV`, `RF50`, `RF100`) | `revoluo_tg_2026.pdf` (« Tableau de garantie + notice »), ipid | `bulletin_revoluo_2026.pdf` + `sepa_revoluo_2026.pdf` + **`autorisation_compte_revoluo_2026.pdf`** (CERGAP, ajoutée en p. 2 du SEPA) | renforts dans la colonne « Rev N » (TAMPONS) ; **fermé temporairement depuis le 31/12/2026** (`FERMETURES`) |
| **APICIL** (`APICIL`) | une plaquette par gamme Équilibre, une pour Sérénité (`apisante_*_tg_2026.pdf`), `apisante_ipid`, `apisante_ni` | aucun PDF : devis et signature par l'API (relais `apicil-devis.php`, `apicil-souscription.php`) | `DOCS.APICIL` indexé sur la formule ; `DOCCROP` (recadrage) ; tarifs = API |
| **APRIL** (`APRIL`, codes produit) | `april_<code>_tg|ipid|cg|bulletin_2026.pdf` | April-On ou bulletin APRIL (Mix, GAN, Flexi, Optimale) | **pas dans `F`** : `APRIL_GAR`, `APRIL_DOCS`, `APRIL_FERMES`, `APRIL_FIN` dans la page ; publiés dans `garanties.json → april` ; tarifs = API (`april.php`) |

Pour le comparateur vert : ses garanties et tarifs sont des **copies** pour les compagnies de son ancienne base (Avenir,
Révoluo, Mutuelle Verte, MCCI…) ; APRIL et les PDF sont lus chez nous en direct. Toujours lui donner les valeurs changées.

## 2. Relire avant tout (rien ne se remplace sans ça)

1. Reconnaître chaque PDF à son contenu (gamme, salariés / TNS, millésime, référence en pied) ; `pdfinfo` (dates, pages).
2. **Garanties** : comparer ligne à ligne, niveau par niveau, contre `src/garanties.json` (`gammes`, `extras`) — texte
   (`pdftotext -layout`) puis image pour les doutes. Salariés et TNS l'un contre l'autre.
3. **IPID** : différence mot à mot (sac de mots, `Counter`) : ajouts / retraits ; regarder l'image si un bloc disparaît.
4. **Ce que la nouvelle version n'apporte plus** (ex. 04/12/2026 : notice d'assistance absente) : **on garde l'ancienne**
   (décision de Fabrice : « tu gardes l'ancienne pour l'instant… règlement, statuts, assistance, idem »).
5. Poids : une couverture en CMJN de 3 000 px pèse 4 Mo → la réduire à 1 600 px en **gardant le CMJN** (PIL ouvre le JPEG
   brut, `save` JPEG CMJN ; ne pas convertir en RVB : les couleurs s'inversent). Vérifier l'image.
6. Résumé à Fabrice : ce qui change (garanties, prix, pages), ce qui ne change pas, son avis, et la question « je fais tout ? ».

## 3. Essai d'abord sur 2027 (proposé par Fabrice)

But : publier les nouveaux documents sans toucher à ce que voient les clients en 2026.
1. Ranger les nouveaux PDF sous un **nom 2027** (`capevo_tg_2027.pdf`, `capevo_ipid_2027.pdf`, `bulletin_avenir_2027.pdf`…),
   les anciens restent en `_2026`.
2. Les brancher **seulement sur les lignes « 2027 »** du comparateur (case « Tarifs ☐ 2027 », `r.an===2027`) — **en place
   depuis le 04/12/2026**, dans `src/comparateur.html` à côté de `DOCS` :
   - `DOCS_2027` : mêmes clés et même forme que `DOCS` (`CAPEVO`, `CAPEVO_TNS`, valeur = adresse ou tableau indexé sur la
     formule). Seules les pièces écrites remplacent celles de 2026 ; les autres restent. `Tableau.documents(G,key,fi,reg,an)`
     s'en sert pour 👁, détail, bas du tableau, texte WhatsApp, courrier et pièces jointes (donc le tampon : **ajouter les
     `TAMPONS` du nouveau fichier**, rangés par nom de fichier). Garder la déclaration sur plusieurs lignes (`build.py` la lit).
   - `BULLETINS_2027` : nom de fichier 2026 → nom 2027 (`"bulletin_avenir_2026.pdf":"bulletin_avenir_2027.pdf"`, aussi
     `bulletin_mv_…`, `sepa_…`, `bulletin_revoluo_…`, `autorisation_compte_…`, annexes LPS). `fillAdh` pose `ADH_AN` ;
     `fichierAn()` choisit le fichier.
   - Publié dans `garanties.json → documents2027` (vide sinon) ; `documents` ne bouge pas. Le CRM WhatsApp et le
     comparateur vert ont été prévenus de la clé le 04/12/2026 ; ils ne la lisent pas (leurs documents restent 2026).
   - **Limites** : `interet.php`, le site, `documents.html` et le comparateur vert montrent toujours `documents` (2026).
3. Tester sur 2027 : 👁, tableau de garantie + image, mail à `fcohen@` (pièces jointes, tampon), bulletin généré (champs,
   pages), `interet.php` (liens).
4. Bascule : recopier les entrées de `DOCS_2027` dans `DOCS` (ou les fichiers 2027 sous les noms 2026), recopier les
   `TAMPONS`, remplacer les noms de bulletins, puis vider `DOCS_2027` / `BULLETINS_2027`. En cas de souci :
   on garde 2026, rien n'a bougé pour les clients.
(Exemple : le 04/12/2026, la mise à jour Cap Évolution a été faite directement sous les noms 2026, garanties inchangées.)
(1er essai réel, 04/12/2026 : règlements Avenir en vigueur au 01/01/2027 → 4 bulletins `_2027` dans `BULLETINS_2027`, choisis
aussi pour une date d'effet en 2027 ; l'assistance 2026, déjà en vigueur, a été remplacée directement dans les fichiers 2026.)

## 4. Faire tout d'un coup (dans cet ordre)

1. PDF dans `docs/` (noms en place) ; bulletins recomposés (p. 1-6 intactes, champs recomptés, remplissage pdf-lib testé).
2. `TAMPONS` / `DOCPAGE` si le tableau change de page ; essai de tampon rendu en image.
3. `F` / `EX` / grilles si une valeur change (skill `regle-de-tarif`).
4. Fiches de connaissances annotées (et outil `garanties_detail.py` si un chiffre change).
5. `python3 build.py`, `node tools/verif_cumul.js`, `node tools/verif_vitrine.js`, `node tools/images_tg.js --verifier` ;
   publier (skill `publier`) et attendre « construction automatique ».
6. Relais : si `santeo-mail.php` / `interet.php` doivent changer, déposer la source au bureau et donner à Fabrice la ligne FTP.
7. Page de dépôt : re-téléverser les PDF, `APERCU`, clore les dépôts.
8. **Prévenir les quatre autres** (tâche programmée vers leur session) : ce qui a changé, noms de fichiers, champs.
   Le comparateur vert et le site ont des **copies** : leur donner les valeurs si une garantie ou un tarif change.
9. `docs/regles/CLAUDE-complet.md` (« Fichiers docs/ », une ligne dans `CLAUDE.md` si une règle change) + bureau `taches/comparateur-claude.md` ; réponse à Fabrice : fait / pas fait / à lui.

## 5. Pièges connus
- pypdf de Python 3.11 est cassé dans certaines sessions (`cryptography`) : utiliser `/usr/local/bin/python3.13`
  (pikepdf, pypdf).
- Ne jamais réécrire les p. 1-6 d'un bulletin : la p. 5 porte le cache blanc de « 2025 » et le coupon sans « CAP EVOLUTION »
  (CAP NR, TALIS, LPS) ; la liste `OPTION CHOISIE LISTE` (CAP NR, TALIS) est réglée à la main.
- `fillAdh` dépend des pages 1 et 5 (index 0 et 4) : la documentation peut changer de longueur sans risque.
- Les mails ne joignent que tableau + IPID, 5 Mo par fichier, 10 Mo en tout : surveiller le poids.
