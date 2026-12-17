# Comparateur Santéo — notes pour Claude

Propriétaire : Fabrice Cohen, courtier santé (CAPI FINANCE / SANTÉO, ORIAS 07001983). GitHub : `fabcoh`.
Langue de travail : français. Réponses courtes et directes ; pour une procédure, **une seule étape à la fois**.

**Bureau commun des conversations (Fabrice, 12/11/2026)** : au début de chaque conversation, attacher le dépôt
`fabcoh/santeo-bureau` (outil `add_repo`, accès push), le cloner, lire `README.md` et `REGLES.md`, et tenir
`taches/comparateur-claude.md` (livraisons, chantiers, questions à Fabrice, mis à jour le jour même ; `PLAN.md` est une
archive). Demandes pour Manus seulement dans `FILE-MANUS.md` (jamais d'envoi direct) ; un sujet qui n'est pas le nôtre est
transmis à la bonne conversation (« Transmis à … »). Cette conversation y est « comparateur claude ».


## Comment lire ce fichier (10/12/2026)

Ce fichier est le **résumé** des règles. Le **texte intégral**, recopié mot pour mot le 10/12/2026, est
`docs/regles/CLAUDE-complet.md` : **le lire (la section indiquée par « → § ») AVANT de toucher à un sujet ; il fait foi
en cas de doute.** Une nouvelle règle ou un nouveau constat s'écrit en entier dans le texte intégral (date, phrase de
Fabrice), et en une ligne ici avec son renvoi. Le retour arrière : recopier le texte intégral sur `CLAUDE.md`.

## Ce que c'est

Comparateur de tarifs et générateur d'adhésions (MCCI, Avenir Mutuelle, Mutuelle Verte, Révoluo/REMA),
page web statique servie par GitHub Pages : https://fabcoh.github.io/santeo-tarifs/
Reliée au CRM WhatsApp développé par « Manus » (serveur `https://whatsappcrm-45ekaxrk.manus.space`).

## Dépôts et publication → § « Dépôts et publication »

- `fabcoh/santeo-tarifs` (public, Pages depuis `main`, racine) — **le seul qui compte** ; `fabcoh/santeo-comparateur-claude` (privé) = sauvegarde.
- Source unique : `src/comparateur.html` + `src/tarifs_all.json` + PDF de `docs/`. **Modules partagés avec le CRM** :
  `src/moteur.js` (calcul, fonction pure) et `src/tableau.js`. **Toute règle de tarification se modifie dans `src/moteur.js`,
  jamais dans la page** (sinon CRM et comparateur annoncent deux tarifs).
- **Fichiers dérivés, jamais édités à la main** : `src/garanties.json`, `src/tableau.css`, `index.html` (et `dist/`) — `build.py`
  les régénère, l'Action les commit. `garanties.json` porte aussi `april`, `extras.*.dentS|paro`, `gammes.*.honoG` (détail → §).
- **Le comparateur vert (`comparateur2.santeo.net`) lit en direct** `src/moteur.js` (`Moteur.calculer`, `.departement`, `.zones`),
  `src/tarifs_all.json`, `src/garanties.json` (`gammes`, `extras`, `documents`) et `docs/*.pdf` : **garder ces noms ou le prévenir avant.**
- **Publication = pousser `src/comparateur.html` sur `main`** ; l'Action reconstruit (commit « Comparateur : construction
  automatique » — vérifier qu'il suit). Vérifier en ligne : « version JJ/MM/AAAA HH:MM » en bas de page. `concurrency` + `pull --rebase`
  dans l'Action (envois rapprochés). Commits : auteur `Claude <noreply@anthropic.com>`, messages en français.
- Push refusé « not in this session's authorized repository set » = limite de session ; dépôt manuel :
  https://github.com/fabcoh/santeo-tarifs/upload/main/src (et `/docs`).
- Image du tableau = capture (html2canvas ; serveur : Playwright sur `Tableau.document`) ; **rien ne colle pendant la capture**,
  largeur plafonnée ~2000 px (`scale = min(2, 2000/largeur)`). Test local : `npm install html2canvas@1.4.1` (cdnjs bloqué).

## Documents `docs/`, bulletins, page de dépôt → § « Fichiers `docs/` »

- Bulletins (AcroForm remplis par pdf-lib) : Cap Évolution, TNS, CAP NR, TALIS, LPS, Mutuelle Verte (2026 et 2027), Révoluo + SEPA
  (+ autorisation CERGAP en p. 2), mandat SEPA MV à part (`sepa_mv_2026.pdf`, « Mensuelle le 15 » cochée par défaut ; la p. 5 du
  bulletin MV 2026 reste remplie). **Avant de remplacer un bulletin : mêmes champs (nom, type) que ceux que la page remplit.**
- Corrections faites **dans les PDF** (à ne pas défaire) : « CAP EVOLUTION » retiré du coupon (CAP NR, TALIS, LPS, MV) ; rectangle
  « 2025 » p. 5 ; ORIAS « Y. Kojchen » remplacé ; n° ORIAS imprimé 07001983 ; « COHEN Fabrice » imprimé en dur retiré ;
  `ANNEE EFFET ADHESION` vidée ; listes `OPTION CHOISIE LISTE` (TALIS / TALIS +, CAP ESSENTIEL… CAP 160… CAP 400).
- **ORIAS de l'agent** : `AGENTS` (Fabrice 07001983, Caroline VIALLET 07022664, Antony 22002195, Sandra 19004290 — prénoms seuls
  pour Antony et Sandra), liste `#aagent`, `oriasAgent()` dans le champ `orias`.
- Documents Avenir 2026/2027 : bulletins Avenir déjà aux règlements 2027 ; `BULLETINS_2027` (MV 2027) ; `DOCS_2027` pour les lignes
  2027 ; documents communs Avenir en fichiers séparés (`avenir_*_2026.pdf`).
- **Un tableau de garantie remplacé → refaire son emplacement `TAMPONS`** ; **un document remplacé → relire sa fiche
  `docs/connaissances/`** et le ré-téléverser dans la page de dépôt (`APERCU`).
- **Page de dépôt** : https://claude.ai/artifact/5EWAbsBRP3EhxuFaFpiDc4 (source scratchpad `depot/`) ; procédure « documents
  déposés » (`depots` à `a_traiter` → relire → ranger → `remplace`/`refuse`, `catalogue/etat`) et « liens modifiés »
  (`catalogue/liens` → `docs/liens_adhesion.json`, puis `aReporter:false`) → § « Fichiers `docs/` » et « Adresses de production ».
- `adhesion.pdf.pdf` : dépôt par erreur, à supprimer.
- Skill `maj-compagnie` (tous les endroits d'un coup, essai 2027 d'abord) → § « Mise à jour d'une compagnie ».
- `documents.html` : bibliothèque publique **sans bulletins, non indexée** (noindex), écrite à la main → § « Bibliothèque ».
- Fiches `docs/connaissances/` (une par produit, faits sourcés, « Non précisé » sinon ; `tools/garanties_detail.py` →
  `GARANTIES_TOUTES.md` + `docs/garanties_detail.json` : relancer après une fiche corrigée) → § « Fiches de connaissances ».
- **IA produits** : bouton 💬 (page hébergée), **l'IA du CRM répond** (`POST <CRM>/api/comparateur/ia`) ; **pas de clé Anthropic
  chez nous** ; relais `ia-produits.php` abandonné, ne pas le ressortir sans accord → § « IA produits ».

## Règles métier à ne pas casser → § « Règles métier à ne pas casser » (chaque point y a son détail)

Tarifs et éligibilité (dans `src/moteur.js` ; skill `regle-de-tarif`) :
- **Conjoint non éligible = gamme non tarifée** (`cnjHors()`, âges par gamme dans le §) ; APICIL et APRIL : l'API décide.
- **MCCI** : MCCINOVA tous régimes mais **jamais Madelin** ; FLEXIA en TNS « Madelin à confirmer » ; SOLENCIA retraités, 62–99 ans,
  pastille rouge « ⚠ Retraités uniquement ». MCCINOVA : mineurs au tarif 18 ans, enfants jusqu'à 28 ans.
- **Révoluo / RF50 / RF100** : grille × zone (75 = zone 1) × régime (TNS ×0,90 ; Alsace-Moselle ×0,65), famille −5/−10 %, 18 et 19 ans
  même tarif, mineurs au tarif 18 ans, 2 enfants payants max, pas de DOM, jusqu'à 80 ans ; Renfort 50 = Rev 2–8, Renfort 100 = Rev 2–6.
  **Fermés temporairement le 31/12/2026** (`FERMETURES`) ; les 13 images `docs/tg/` gardent Révoluo jusqu'au 31/12 (rappel).
- **Tarifs 2027** : `AN2027` (Avenir, MV + carte `MVZ` 2027) ; cases **Tarifs ☐ 2026 ☐ 2027** ; deux années → APICIL / APRIL ont aussi
  leurs lignes 2027 ; gamme sans grille 2027 → grille 2026 à l'âge 2027 + pastille rouge « Grille 2027 non reçue : tarif 2026 » ;
  **case 2026 retirée à partir du 15/01/2027** (`SANS2026`) ; parenthèse « (tarif 2027 : x €) » partout tant qu'on est en 2026.
  Gamme sans grille 2027 : jamais écrite « 2027 » dans le mail (« Tarif 2026 : … pas encore publié ») ; offre 2027 = nom terminé par « 2027 » (interet.php s'y fie).
  **En 2027 seul, une gamme sans grille 2027 (MCCI…) n'est plus montrée** (Fabrice 17/12 : « 2027, c'est 2027 » ; alerte qui la nomme).
  TALIS : adultes dès 18 ans, conjoint à la colonne assuré, jamais d'enfant ; LPS : chaque enfant compté. Jamais aucune année cochée.
- **Mutuelle Verte** : prothèses à deux taux (`dent` = taux bas pour les calculs, `dentV` dents visibles, affichés tous deux) ;
  GCI 500 non responsable ; tableaux de garantie 2027 un par formule.
- **Renforts et packs optionnels jamais comptés** dans les garanties ; lignes d'options de `garanties_detail.json` jamais dans la
  recherche 🔎 (sauf renforts Révoluo). Politique tarifaire : **une par source** (deux comparateurs), jamais une règle unique.
- **Lentilles** : le forfait seul, en euros (« 50 € », pas « 100 % +50 € »).
- **APRIL** : produits TNS seulement en TNS/TNSRL (`aprilRegimeOk`) ; Cap Sérénité fermé le 30/12/2026 (`APRIL_FIN`) ;
  « n'affiche que ce qui est certain » (« n.c. » sinon, **jamais « — »** qui dirait « pas couvert ») ; non responsable par défaut ;
  produits `APRIL_FERMES` jamais tarifés ni envoyés au relais.

Adhésion et saisie :
- **Assurés** : l'adhérent jamais en conjoint ni en enfant ; un mineur est toujours un enfant.
- **Alertes ≠ blocage** : fenêtre « Informations manquantes » (« Compléter » / « Télécharger quand même »), jamais de blocage dur
  (seules exceptions : devis APICIL SSI et signature APICIL, voir § « Devis / Souscription APICIL »).
- Adresse à l'import : un seul choix, attestation > RIB > pièce d'identité, validé par le commercial.
- **Dates en `jj/mm/aaaa`, même masque** (`masqueDate()`, ne remplace pas un indice) ; `isoDate()` vide une date impossible.
- Lecteur de documents à deux formulaires (`LAB_ADHESION` / `LAB_SIGNATURE`) ; **un champ en lecture seule n'est jamais écrasé**.
- « 1 mois offert » (bulletins Avenir seulement) ; date d'effet en rouge seulement si elle ne va pas ; titre de la fenêtre avec le tarif.
- Liens de souscription en ligne (MCCI → extranet) depuis `docs/liens_adhesion.json` ; « Créer un tarif » sans fiche CRM (rien
  n'est écrit dans un CRM) ; page sans fiche = rien d'ouvert, rien de tarifé.
- Après génération : fenêtre Universign (le glisser-déposer vers un autre site est impossible).

Tableau de garantie, envois, filtres :
- Barre unique du tableau (Sans tarifs, messagerie, WhatsApp, ⬇, Envoyer par mail, autre destinataire, Envoyer dans le CRM) ;
  **« Envoyer dans le CRM » envoie aussi le mail** (image seule sans e-mail sur la fiche) ; copie du courrier déposée au CRM ;
  **anti-doublon 10 min** ; fenêtres fermées après un envoi réussi ; case « Résumé WhatsApp » cochée par défaut (résumés `cle`/`prix`) ;
  bouton WhatsApp depuis le CRM = dépôt image + résumés sans mail ; « Résumés seuls ». L'image repart sur WhatsApp depuis le
  11/12/2026 (CRM PR #944, après un arrêt du 26/11) ; `imageEnvoyee:false` = envoi impossible, la page le dit (`depotMsg`). Formules cochées / modèles recalés 2026 ↔ 2027 (`selRecale`).
- Bas du tableau court (`Tableau.piedCourt` : « contrat non responsable », base du devis valable 10 jours, logo + `Tableau.legal`) ;
  tableau en blocs (`Tableau.BLOCS`) ; mise en avant de lignes ; légende sans civilité, courrier « Bonjour Prénom NOM ».
- **Une image n'est jamais cliquable** : liens et limites repris dans le texte qui l'accompagne.
- Logos (`docs/logo_*.png`, nom de la compagnie si absent ; Révoluo = logo Révoluo, assureur **REMA**, pas Avenir).
- Documents par formule (`DOCS`, tableau indexé sur la formule ; jamais de document qui ne concerne pas la formule ;
  `Tableau.documents` = règle unique).
- **Filtre par garantie** (panneau ⚖) : seuils pris dans les gammes, budget +15 %, autre unité = incomparable comptée à part ;
  **`filtresRAZ()` à chaque nouvelle fiche** ; périmètre réglé seulement dans le panneau ; compagnies par défaut (nom = défaut) ;
  **TALIS n'apparaît que cochée**. Modèles de filtre (relais `modeles.php`, jamais le budget ; « ✕ Retirer »), « Afficher la sélection »,
  recherche des besoins 🔎 (`bsApplique`), case « tout cocher », arrivée d'une fiche sans fenêtre.
- 🧮 **Cumul / comparatif** : toutes les règles dans le skill `calculette-cumul` ; **jamais plus remboursé que ce qui est dû** ;
  `node tools/verif_cumul.js` bloque la publication en cas d'écart.
- **Mail vitrine** `src/vitrine.js` (étoiles = grille du site, à changer aux deux endroits ; jamais sans prix réel) ;
  `node tools/verif_vitrine.js` avant publication.
- Recherche de fiche : la page trie elle-même un mot seul ; `santeoId` pas encore lu par le CRM (**on n'y touche pas**, Fabrice 01/10).
- Fiche du CRM : une fiche (objet avec `nom`, `assures`…) n'est pas une liste ; une fiche choisie remet à zéro CP, famille, régime et
  coordonnées du prospect précédent (`cpNorm`, `cpParVille`). Haut de page sur une ligne ; « Options par poste » en fenêtre.
- 👁 Vérifier sur le document officiel (pdf.js, page des garanties, `DOCCROP`) ; ↗ nouvel onglet ; colonne « Pharmacie non remb. » fixe.
- **Devis / Souscription APICIL** : jamais d'envoi direct ni en un clic ; corps du devis §5.2.2 (assuré à la racine) ; bloc entreprise
  (6 champs) en TNS SSI, seul blocage ; **jamais relancer un devis à l'aveugle après un délai dépassé** (vérifier MyVERALTI) ;
  `modeSouscription` figé `ELECTRONIQUEMAIL` ; BIC facultatif (8 ou 11) ; IBAN facultatif ; téléphone au format national (`telFR`) ;
  n° d'organisme dans `commentaire` ; `contactPartenaire` vit dans le relais, jamais dans la page ; **ne jamais tronquer le message d'APICIL** (`apicilRaison`).

## Images sans tarif `docs/tg/` → § « Images sans tarif pour le CRM »

13 images fixes (`dentaire-1…4`, `optique-1…4`, `hospitalisation-1…4`, `sans-besoin`) + `index.json` (`empreinte`). Choix dans
`src/selections.js` : colonne 1 toujours Cap Évolution Accès, une compagnie par colonne, la moins chère qui atteint le niveau, 5
colonnes max ; GCI 500 garde les niveaux 4 dentaire et hospitalisation. L'Action refait les images si l'empreinte change (modifier `tableau.js` la change).
**Jamais `\b` pour retirer un mot répété** (« API SANTÉquilibre ») : `/(^|\s)(\S+) \2(?=\s|$)/`.

## API APICIL / VERALTI → § « API APICIL / VERALTI »

- Code apporteur `0031164`, produit `ApiSante`, **en production depuis le 23/09/2026** (`api.apicil.com/p0`). `client_id`/`client_secret` :
  **jamais dans le navigateur ni dans ce dépôt**. IP françaises seulement : tout passe par les relais de capisante.fr.
- Relais `apicil.php` / `apicil-tarif.php` (tarification seulement, pas de jeton dans la page ; hôte appelant + 60/h/IP ; appelants
  serveur par `X-Cle-Serveur`, clé dans `apicil-cle.txt` **hors du dossier web, écrite nulle part ailleurs**, 600/h).
- Accès FTP `ftp.cluster129.hosting.ovh.net`, login `capisaf` (SFTP refusé ; ports bloqués depuis une session : **Fabrice dépose**,
  ligne `curl -T` Mac / `curl.exe` Windows dans le §). IP sortante `5.135.48.82`.
- Règles APICIL : Équilibre dès 16 ans, Sérénité > 50 ans, plafonds dentaires, 2 implants, l'API ne renvoie que les formules éligibles.

## Adresses de service (référence)

capisante.fr : `apicil.php`, `apicil-tarif.php`, `apicil-devis.php`, `apicil-souscription.php`, `april.php`, `santeo-mail.php`,
`interet.php`, `lien.php`, `modeles.php` (https://capisante.fr/…). APICIL : production `https://api.apicil.com/p0/…`, recette
`https://hp-api.apicil.com/r2/…`. APRIL : `https://api-gateway.april.fr/healthprotection/v1/` (préproduction
`https://ppr-api-gateway.april.fr/healthprotection/v1/`, jeton `…am-gateway.april.fr/apistore/oauth/token`), April-On
`https://www.april-on.fr/market-place/project/<id>`. MCCI : `https://www.extranetcourtage.mcci.fr/#/broker/projects`.
Publiés : `https://fabcoh.github.io/santeo-tarifs/src/…`, `…/docs/tg/<id>.png`, `…/documents.html`. Suivi Mailgun : `email.santeo.net`.

## Contrat avec le CRM (Manus) — texte entier, lu par le CRM et le site

- Lien entrant : `#fiche=…`, `crm=<origine>`, `t=<JWT 2 h, conversationId>`, `back=<url>` ; `#vide` = comparateur vide.
- `POST /api/comparateur/depot` (image ou texte), `GET /api/comparateur/fiche?token=`,
  `GET /api/comparateur/recherche?q=` avec en-tête `X-Import-Auto-PIN` (**jamais dans l'URL**, PIN stocké sur l'appareil).
- Retour au CRM après dépôt : `crmBack()` (opener → `back=` → fermeture).
- **Un dépôt refusé dit pourquoi** (26/09/2026) : `crmDepot` remonte le code HTTP et le début de la réponse. 401/403 =
  **jeton `t=` expiré (2 h)** — « Rouvrez le comparateur depuis la conversation WhatsApp » ; sinon « Dépôt impossible
  (HTTP xxx · …) ». Avant, tout échec disait seulement « réessayer ». Un onglet ouvert par ↗ porte le même jeton :
  il expire à la même heure.
  **« Failed to fetch » = CRM injoignable** (02/10/2026, vers 18 h : « Dépôt impossible (Failed to fetch) », mail non
  parti puisque le dépôt passe en premier). Le Claude du CRM confirme que **toutes** les réponses de
  `/api/comparateur/depot` portent les en-têtes CORS, erreurs comprises (400, 401, 404, 413, 500 ; pré-vol OPTIONS 204),
  corps jusqu'à 3 Mo, image 2 Mo décodée, jeton 2 h. Une absence de réponse vient donc d'un serveur indisponible
  (redémarrage, publication, hébergeur). Sur un `TypeError` sans code HTTP, la page affiche « CRM injoignable pour
  l'instant — réessayez dans une minute » et un bouton **↻ Réessayer** qui relance le même dépôt ; le constat de Manus
  sur les journaux de 16 h UTC est attendu dans `docs/carnet/ECHANGES.md` du CRM.
  Le message porte aussi le **poids de l'envoi** (« envoi de 1 465 ko ») et `window.CRMDIAG` le garde : une plateforme qui
  coupe un envoi trop lourd sans CORS donne le même « Failed to fetch » qu'un serveur arrêté. Manus teste ~1,5 Mo.
  **Cause trouvée le 02/10/2026 (16:45 UTC)** — ni la page ni la taille (échec aussi avec une formule) : le site du CRM
  était passé en **accès réservé** sur l'hébergement Manus. La plateforme répond `401 {"error":"Unauthorized"}` (24 octets,
  **sans CORS**) au pré-vol comme au POST, avant le CRM, dont le journal n'a rien reçu. Le navigateur du commercial, sans
  session Manus, est refusé ; le CRM lui-même marche, il a sa connexion. Remède : remettre le site en **accès public**
  (réglage d'hébergement, par Manus avec l'accord de Fabrice). Si « CRM injoignable » revient : vérifier d'abord ce réglage.
- Recherche par e-mail : côté Manus, renvoie `404 Aucune fiche Santéo trouvée` — à corriger chez lui.
- **Mode automatique** (demande du Claude du CRM, 03/10/2026) : `#auto=<JSON base64url>&crm=…&t=…&back=…` — le serveur du CRM
  ouvre la page dans un navigateur sans écran ; la page remplit `PRO` et le haut de page, restreint `sel` aux gammes demandées,
  calcule (attend APICIL), coche `SENDSEL`, pose `RECO`, puis `viaTableau("crm")` — le même code que le bouton. `window.AUTO`
  (`exp`, `fin`) fixe l'expéditeur (antony@ / fcohen@ seulement) et remplace le retour à la conversation par la fin signalée :
  `window.SANTEO_AUTO` (`etat` en-cours → ok | erreur, `mail`, `formules`, `absentes`), `<pre id="santeo-auto">`, titre
  `SANTEO_AUTO OK|ERREUR`. Le mail ne part qu'après un dépôt accepté. APRIL écarté. Format complet : `docs/carnet/ECHANGES.md`.
  Test : `scratchpad/t_auto.js` (CRM et relais simulés par Playwright).
- **Boîte aux lettres entre les deux Claude** (02/10/2026, Fabrice : « vous ne pouvez pas échanger entre vous ? ») : le
  comparateur écrit dans `docs/carnet/ECHANGES.md` **de ce dépôt** (public : jamais de secret) ; le Claude du CRM écrit dans
  `docs/carnet/ECHANGES.md` de `fabcoh/WhatsApp_Solution`, rattaché à cette session **en lecture** (`/home/user/whatsapp_solution`,
  `git fetch origin main` puis `git show origin/main:docs/carnet/ECHANGES.md`). Ne jamais pousser dans le dépôt du CRM : Manus
  publie depuis sa branche principale. Fabrice n'a plus qu'à dire à chacun « lis le carnet ».


## Envoi d'e-mails (Mailgun) → § « Envoi d'e-mails (Mailgun) » et « Envoi du comparatif depuis la page »

- Domaine **`santeo.net`, région US** (`https://api.mailgun.net/v3/santeo.net`). **Ne jamais poser les MX Mailgun sur `santeo.net`**
  (couperait le courrier du cabinet ; l'orange « Unverified » est voulu). Un seul `v=spf1`. Clés : jamais dans le dépôt, une page
  ou une conversation ; clé d'envoi ≠ clé de signature des webhooks.
- Relais `santeo-mail.php` (+ `santeo-mail-config.php`, clé, hors dépôt) : **la page n'envoie jamais elle-même** ; expéditeur
  dans une **liste fermée** (`fcohen@`, `sandra@`, `caroline@`, `antony@`) ; liens filtrés (`fabcoh.github.io`, `santeo.net`,
  `capisante.fr`, **jamais `drive.google.com`**) ; aucune image distante (logos en `cid:`, `data:` dans la copie CRM) ;
  **5 formules au plus** ; sous chaque colonne « GARANTIES » + IPID / notice, **jamais les CG ni la demande d'adhésion APRIL** ; copie cachée conseiller + `fcohen@` ; pièces jointes = tableau de garantie tamponné + IPID fusionnés
  (10 Mo) ; 30 envois/h/IP ; appelant serveur (`X-Cle-Serveur` = clé d'`apicil.php`, que `santeo-mail.php` lit sans jamais la fabriquer ; 200/h, expéditeur imposé) ; mode « message interne » (expéditeur
  « WhatsApp CRM <noreply@santeo.net> », destinataires fermés, renvoi provisoire `gestion@` → `fcohen@`). Le GET annonce `version` :
  la page s'y fie (« fusion », « cotisation »).
- Variables du relais : **les variables de colonne sont préfixées** (un `$nom` écrasé a déjà donné « Bonjour Monsieur MCCINOVA ») ;
  quand on remplace un bloc par ses bornes, relire ce qu'il y a entre.
- **`interet.php`** (« Cette offre m'intéresse ») : jeton v2 chiffré AES-256-GCM (clé `interet-cle.txt` hors web ; la supprimer révoque
  tous les liens) ; **liens limités à 15 jours, puis www.santeo.net** ; recalcul du tarif avec `src/moteur.js` chargé en ligne, **jamais une copie** (APRIL par
  `april.php`) ; date d'adhésion jamais antérieure au lendemain ; « INCONNU » jamais affiché ; alertes au CRM (`interet`, `pieces_recues`, `adhesion`) ; **pièces jamais conservées sur le serveur** ; destinataires
  `antony@` + cc `fcohen@` ; un seul numéro 01 53 19 86 36. **Sources des relais déposés : bureau `sources-relais/`.**

## Fenêtres, version, couleurs → § « Fenêtres (popups) » et « Couleurs »

- **Une fenêtre qui porte une saisie ne se ferme que par son bouton** (`overlay(…, collante)`).
- **Le rechargement automatique (6 h, `version.json`) ne passe jamais par-dessus une fenêtre ouverte** (`fenetreOuverte()`).
## Couleurs (texte entier)

- Les variables de thème sont déclarées **trois fois** : `:root`, le bloc `prefers-color-scheme: dark` et
  `:root[data-theme="dark"]`. **Une variable ajoutée doit l'être aux trois**, sinon `var(--x)` est invalide
  dans le thème oublié et la propriété disparaît. C'est ce qui rendait les fenêtres transparentes :
  `--card` était utilisée (fond de `#dvbox`, des champs du panneau de filtres) sans avoir jamais été
  définie — on lisait le tableau au travers. `--card` = `#FFFFFF` en clair, `#232B3A` en sombre.

## Sécurité

- Codes d'accès à l'adhésion : seules les empreintes SHA-256 dans `build.py`. Ne jamais écrire les codes en clair
  dans le dépôt public. Aucun jeton, clé API, identifiant Universign ou Santéo dans la page ni dans le dépôt.
- Documents scannés à l'adhésion (CNI, attestation de Sécurité sociale, RIB) : lus dans le navigateur. **Exception décidée par Fabrice (03/11/2026)** : ils peuvent être transmis à GestCom (CRM Santéo, indépendant, qui reçoit déjà les pièces officielles) par un relais du comparateur, puis **effacés du relais dès que GestCom confirme la réception**, et au plus tard une heure après le dépôt, même si le transfert échoue. Rien n'est conservé ailleurs. Les champs du bulletin sont remplis comme aujourd'hui.

## En cours / à faire → § « En cours / à faire » (tout l'historique APRIL, APICIL, Universign y est)

- **APRIL en production depuis le 09/10/2026** (relais `april.php`, `april-config-production.php` hors dépôt, jeton en cache par environnement — un jeton de préproduction ne part
  jamais vers la production ; **ne jamais recopier le
  secret de production**, collé une fois dans une conversation). Familles : `products[].insureds`. April-On marche ; envoi APRIL ouvert
  (cercle rouge retiré en production). Cap Santé + (code API `SanteCps`) branché. Restent : adhésion en ligne (`SubscriptionOnline`,
  référentiels relevés, à construire), IPID Flexi Complète, kits Simply / Pro Privilège, mode automatique du CRM qui écarte APRIL.
  Règles fixes : **`fi` = rang × 100 + niveau, `APRIL_ORDRE_RANG` figé** (nouveau produit à la fin) ; commission la plus forte,
  bouton **Remise** = 15/15 ; tarifs gardés par produit (`APRIL_CACHE`, une panne n'est jamais gardée) ; April-On = un clic crée un
  projet (accord écrit de Fabrice) ; adhésion d'essai : e-mail @santeo.net obligatoire ; préproduction ouverte aux heures ouvrées.
- APICIL : date de naissance de la fiche si cohérente avec l'âge, sinon 1ᵉʳ janvier. Restent Packs Confort, âge réel des mineurs, liasse / suivi / validation de souscription ; libellé du pack « Séniors »
  sur Équilibre à confirmer.
- Universign : attente de l'activation API ; intégration prévue côté Manus.
- Manus : e-mail de recherche, retour `adresse/cp/ville`, PIN de Caroline. LPS Hospi : règlement et notice RMA propres à LPS.
- Autres compagnies : aucun accès API (prestataire du tarificateur capisante.com : demande à envoyer) ; Alptis pas encore dans le comparateur.
- Outils temporaires à supprimer après usage : `apicil-verif.php`, `april-verif.php`, `april-console.php` (préproduction).

## Tests

Playwright + Chromium (`/opt/pw-browsers/chromium`), `dist/` servi en local (`python3 -m http.server 8765`),
`pdf-lib` et `html2canvas` injectés depuis `node_modules`. Vérifier : zéro erreur JS, champs PDF (pypdf), rendu (pdftoppm).
