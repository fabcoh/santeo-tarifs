#!/usr/bin/env python3
"""Construit toutes les versions du comparateur Santéo à partir de src/.

  python3 build.py

Produit dans dist/ :
  clients.html            lien clients (claude.ai) — sans popup d'import, avec bulletin
  crm-public.html         lien du bouton € (claude.ai, public) — import, sans bulletin, icône 🔒
  adhesion-privee.html    lien privé Fabrice (claude.ai) — import + bulletin PDF, badge rouge
  comparateur-claude.html page autonome hébergeable dans le CRM Manus — tout, sans code (auth CRM)
  index.html              page GitHub Pages — import automatique par le lien, copie d'image directe,
                          bulletin PDF derrière un code d'accès (ADH_PASSWORD ci-dessous)
"""
import base64, hashlib, json, pathlib, datetime, subprocess, tempfile
# Horodatage de construction : ISO en UTC, la page l'affiche dans l'heure locale du navigateur
BUILD = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

# Code d'accès au bulletin d'adhésion sur GitHub Pages (seule son empreinte SHA-256 est publiée).
# Pour le changer : modifier ici, relancer build.py, pousser dist/index.html sur santeo-tarifs.
# Codes d'accès à l'adhésion : seules les empreintes SHA-256 figurent ici (dépôt public).
# Pour changer un code : python3 -c "import hashlib;print(hashlib.sha256(b'NouveauCode').hexdigest())"
ADH_GATE = ",".join([
    "771b132d4416ba004e694647abf789f5a5ac3c076eb4cca1b1dff3252873f486",
    "d8be6f5e88953c3603fa0a5aaed3819710944f30c8f1c974b08232a76b41d05f",
    # 3e code ajouté à la demande de Fabrice (14/11/2026, pour Antony sur téléphone)
    "02023546b4039abe3b9f355c23dafd9119570f301a024e2fd2ff3186ae54060c",
])
ROOT = pathlib.Path(__file__).parent
# Ce fichier fonctionne qu'il soit a la racine du depot ou dans src/
if not (ROOT/"src").exists() and (ROOT.parent/"src").exists():
    ROOT = ROOT.parent
SRC, DIST = ROOT/"src", ROOT/"dist"
DIST.mkdir(exist_ok=True)

tpl  = (SRC/"comparateur.html").read_text(encoding="utf-8")

# ---------------------------------------------------------------- garanties.json
# Les garanties par formule vivent dans comparateur.html (objets F, EX, COMP, TGNOTE,
# TGROWS) : c'est la page qui les affiche, c'est elle qui fait foi. On les republie
# telles quelles en JSON pour que le CRM WhatsApp lise les memes valeurs, sans jamais
# les recopier a la main. La page, elle, ne depend pas de ce fichier.

def _bloc(nom, ligne_debut):
    """Texte d'une declaration JS, de sa ligne d'ouverture au « }; » en debut de ligne."""
    i = tpl.find(ligne_debut)
    if i < 0:
        raise SystemExit("build.py : declaration introuvable dans comparateur.html — " + nom)
    fin = tpl.find("\n};", i)
    if fin < 0:                      # declaration tenant sur une seule ligne
        fin = tpl.find("\n", i)
        return tpl[i:fin]
    return tpl[i:fin + 3]

def ecrire_garanties():
    decls = "\n".join([
        _bloc("F", "const F = {"),
        _bloc("EX", "const EX={"),
        _bloc("TGNOTE", "const TGNOTE={"),
        _bloc("LIMITES", "const LIMITES={"),
        _bloc("DOCS", "const DOCS={"),
        _bloc("DOCS_2027", "const DOCS_2027={"),
        _bloc("COMP", "const COMP={"),
    ])
    # APRIL (Fabrice, 14/11/2026 : « oui ») : la page pose F.APRIL / EX.APRIL a l'execution, fi = rang x 100 + niveau.
    # On rejoue ce code tel quel, puis on publie a part, un produit par entree, des tableaux denses (indice = niveau - 1).
    # Hors de « gammes » : les images docs/tg et les lecteurs actuels ne changent pas.
    def _entre(debut, fin):
        i, j = tpl.find(debut), tpl.find(fin)
        if i < 0 or j < i:
            raise SystemExit("build.py : bloc APRIL introuvable — " + debut)
        return tpl[i:j]
    april = "\n".join([
        _entre("const APRIL_PRODUITS=[", "// Rang de chaque produit"),
        _entre("const APRIL_ORDRE_RANG=[", "// Produits de la liste que le relais"),
        _entre("const APRIL_FERMES={", "// Produits TNS"),
        "const APRIL_TNS=new Set(APRIL_PRODUITS.find(g=>g[0]===\"TNS\")[1].map(x=>x[0]));",
        _entre("const APRIL_GAR={", "const APRIL_REG="),
    ])
    # Les lignes du tableau vivent desormais dans src/tableau.js, partage avec le serveur.
    dump = decls + "\n" + april + "\nconst TGROWS = require(" + json.dumps(str(SRC/"tableau.js")) + ").POSTES;\n" + """
const postes = TGROWS.map(([libelle, src]) => src.startsWith("x:")
  ? {cle: src.slice(2), libelle, source: "extras"}
  : {cle: src, libelle, source: "gammes"});
// Produits APRIL publies : ouverts a notre compte et dont les garanties sont lues dans un document APRIL
// (sans document : Simply, Pro Privilege, Protect, Cap Serenite, tout en « n.c. » — non publies).
const APRIL_NOM_ = {}; APRIL_PRODUITS.forEach(g => g[1].forEach(([c, l]) => { APRIL_NOM_[c] = l; }));
const aprilOut = {avertissement: "Produits APRIL : une entree par code produit APRIL (celui du relais april.php). "
  + "Tableaux par niveau : indice 0 = niveau 1. fi = rang x 100 + niveau est l'identifiant de la ligne APRIL dans le comparateur.",
  gammes: {}, extras: {}, limites: {}, documents: {}};
for (const code of APRIL_ORDRE_RANG) {
  const g = APRIL_GAR[code];
  if (!g || APRIL_FERMES[code] || g.hospO.every(v => v === "n.c.")) continue;
  const fis = g.niv.map(n => APRIL_RANG[code] * 100 + n), pick = a => fis.map(fi => (a && a[fi] != null) ? a[fi] : null);
  const gam = {label: "APRIL " + (APRIL_NOM_[code] || code), ins: "april", resp: g.resp === true,
    tns: APRIL_TNS.has(code), rang: APRIL_RANG[code], niv: g.niv, fi: fis, names: pick(F.APRIL.names)};
  for (const k of ["hospO","hospN","honoG","honoO","honoN","dent","opt","aud","ch","md"]) gam[k] = pick(F.APRIL[k]);
  aprilOut.gammes[code] = gam;
  const ex = {}; for (const k of Object.keys(EX.APRIL)) if (k !== "cumCode") ex[k] = pick(EX.APRIL[k]);
  aprilOut.extras[code] = ex;
  aprilOut.limites[code] = pick(LIMITES.APRIL).map(v => v || "");
  const d = {};
  for (const k of ["Tableau de garantie + notice", "IPID"]) { const v = pick(DOCS.APRIL[k]); if (v.some(Boolean)) d[k] = v; }
  aprilOut.documents[code] = d;
}
// Retire de F / EX / LIMITES / DOCS ce que le code de la page vient d'y poser : « gammes » ne change pas.
delete F.APRIL; delete EX.APRIL; delete LIMITES.APRIL; delete DOCS.APRIL;
console.log(JSON.stringify({
  genere: process.argv[1],
  source: "src/comparateur.html — objets F, EX, COMP, TGNOTE",
  avertissement: "Synthese des tableaux de garantie. Seuls les documents contractuels (TG, notice, IPID) font foi.",
  compagnies: COMP, postes, gammes: F, extras: EX, notes: TGNOTE,
  limites: LIMITES, documents: DOCS, documents2027: DOCS_2027, april: aprilOut,
}, null, 1));
"""
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as fh:
        fh.write(dump)
        chemin = fh.name
    try:
        sortie = subprocess.run(["node", chemin, BUILD], capture_output=True, text=True)
    except FileNotFoundError:
        print("build.py : node absent — src/garanties.json laisse en l'etat.")
        return
    finally:
        pathlib.Path(chemin).unlink(missing_ok=True)
    if sortie.returncode:
        print("build.py : extraction des garanties impossible — src/garanties.json laisse en l'etat.")
        print(sortie.stderr.strip()[:500])
        return
    # Reecrit seulement si le contenu change, pour ne pas polluer l'historique a chaque build.
    cible, neuf = SRC/"garanties.json", sortie.stdout
    ancien = cible.read_text(encoding="utf-8") if cible.exists() else None
    def sans_date(t):
        try: d = json.loads(t); d.pop("genere", None); return json.dumps(d, sort_keys=True)
        except Exception: return t
    if ancien is None or sans_date(ancien) != sans_date(neuf):
        cible.write_text(neuf, encoding="utf-8")
        print("src/garanties.json regenere :", len(json.loads(neuf)["gammes"]), "gammes")

ecrire_garanties()

data = (SRC/"tarifs_all.json").read_text(encoding="utf-8")
b64  = base64.b64encode((SRC/"bulletin_avenir.pdf").read_bytes()).decode()

# Modules partages avec le serveur du CRM : recopies dans la page pour qu'elle reste
# un fichier unique, et publies tels quels dans dist/ pour etre charges par Node.
# Feuille de style de la page, republiee telle quelle : le serveur du CRM rend le
# tableau de garantie avec exactement les memes regles, sans copie a maintenir.
_i = tpl.index("<style>") + len("<style>")
_j = tpl.index("</style>", _i)
(SRC/"tableau.css").write_text(
    "/* Genere par build.py depuis le <style> de src/comparateur.html — ne pas editer. */\n"
    "@import url(\"https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700;800"
    "&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap\");\n" + tpl[_i:_j],
    encoding="utf-8")

MODULES = ["moteur.js", "tableau.js"]
modules = "\n".join((SRC/m).read_text(encoding="utf-8") for m in MODULES if (SRC/m).exists())
for m in MODULES:
    if (SRC/m).exists():
        (DIST/m).write_text((SRC/m).read_text(encoding="utf-8"), encoding="utf-8")
for f in ("garanties.json", "tableau.css"):
    if (SRC/f).exists():
        (DIST/f).write_text((SRC/f).read_text(encoding="utf-8"), encoding="utf-8")

base = (tpl.replace("/*__MODULES__*/", modules)
           .replace("__DATA__", data).replace("__BULLETIN__", b64))

URL = {
  "clients":  "https://claude.ai/code/artifact/6be994e8-c859-47e4-952f-b11dec7e44b7",
  "crm":      "https://claude.ai/code/artifact/960f3fdc-224f-48cb-8d93-e7e0af3d576d",
  "adhesion": "https://claude.ai/code/artifact/b250e322-069b-4841-a2c6-30270337f45e",
}

def variant(crm, adh, adhurl, priv, selfurl, title, hosted=False, gate=""):
    s = (base.replace("__CRM__", "true" if crm else "false")
             .replace("__ADH__", "true" if adh else "false")
             .replace("__ADHURL__", adhurl)
             .replace("__PRIV__", "true" if priv else "false")
             .replace("__SELFURL__", selfurl)
             .replace("__HOSTED__", "true" if hosted else "false")
             .replace("__GATE__", gate)
             .replace("__BUILD__", BUILD))
    if title:
        s = s.replace("<title>Comparateur Santéo</title>", f"<title>{title}</title>", 1)
    return s

def wrap(body):
    return ('<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width,initial-scale=1">\n'
            '<style>:root{color-scheme:light dark}body{margin:0;font:14px system-ui,sans-serif;background:#f6f7f4}'
            'img{max-width:100%}[hidden]{display:none!important}</style>\n</head>\n<body>\n'+body+'\n</body>\n</html>\n')

(DIST/"clients.html").write_text(variant(False, True, "", False, URL["clients"], None), encoding="utf-8")
(DIST/"crm-public.html").write_text(variant(True, False, URL["adhesion"], False, URL["crm"], "Comparateur Santéo CRM"), encoding="utf-8")
(DIST/"adhesion-privee.html").write_text(variant(True, True, "", True, URL["adhesion"], "Comparateur Santéo Adhésion"), encoding="utf-8")
# Page hébergeable complète (CRM Manus : protégée par l'authentification du CRM)
(DIST/"comparateur-claude.html").write_text(wrap(variant(True, True, "", False, "", None, hosted=True)), encoding="utf-8")
# Page GitHub Pages : import automatique (#fiche=), copie d'image directe, bulletin PDF sous code d'accès
(DIST/"index.html").write_text(wrap(variant(True, True, "", False, "", None, hosted=True, gate=ADH_GATE)), encoding="utf-8")
# Numéro de la construction, lu par la page ouverte (Fabrice, 05/10/2026 : « j'ai toujours le grand format ») :
# un onglet resté ouvert compare le sien à celui-ci et se recharge s'il est dépassé.
(DIST/"version.json").write_text('{"build":"'+BUILD+'"}\n', encoding="utf-8")
print("dist/ construit :", ", ".join(p.name for p in sorted(DIST.iterdir())))
