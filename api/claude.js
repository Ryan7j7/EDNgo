/* EDN Go — serveur intermédiaire entre l'application et Claude.
   La clé API reste ici, sur Vercel : elle n'apparaît jamais dans index.html.

   Variables à définir dans Vercel (Settings → Environment Variables) :
     ANTHROPIC_API_KEY        ta clé, commence par sk-ant-   (obligatoire)
     CODE_APP                 un mot de passe de ton choix    (fortement conseillé)
     ANTHROPIC_WORKSPACE_ID   seulement si ta clé n'est liée à aucun workspace
     MODELE                   facultatif, par défaut claude-sonnet-5-5

   Les consignes des fiches et des dossiers sont envoyées par l'application
   (mode « consignes ») : pour changer leur format, seul index.html change.
*/

const MODELE = process.env.MODELE || "claude-sonnet-5-5";
const VERSION_API = process.env.ANTHROPIC_VERSION || "2023-06-01";

const REGLES = `Tu écris pour un étudiant en médecine français de 4e année qui prépare l'EDN.
Contenu conforme aux référentiels des collèges et aux recommandations françaises (HAS) et européennes en vigueur.
Phrases courtes, vocabulaire médical exact, aucune formule de politesse.
Si un chiffre, un seuil ou une posologie est incertain, signale-le avec « (à vérifier) ».
Réponds UNIQUEMENT par un objet JSON valide, sans texte autour, sans bloc de code.`;

const MODES = {
  /* ---------- fiche de pathologie ---------- */
  fiche: {
    max: 3000,
    system: `${REGLES}
Tu rédiges une fiche de révision sur une pathologie, assez détaillée pour l'EDN mais sans surcharge.
Format JSON exact :
{
  "titre": "nom de la pathologie",
  "item": numéro de l'item EDN le plus proche (nombre) ou null,
  "college": "collège principal",
  "a_retenir": ["3 phrases clés maximum"],
  "sections": {
    "physiopathologie": [ { "t": "point", "pourquoi": "mécanisme en une phrase, ou chaîne vide" } ],
    "etiologies": [ ... étiologies ET facteurs de risque ... ],
    "clinique": [ ... signes cliniques ... ],
    "examens": [ ... examens complémentaires : quoi demander et le résultat attendu ... ],
    "prise_en_charge": [ ... urgence, traitement, surveillance ... ],
    "complications": [ ... ]
  }
}
3 à 6 points par section, chaque "t" en 20 mots maximum. Mets les mots essentiels entre **doubles astérisques**.
"pourquoi" : une phrase de 15 mots maximum qui explique le mécanisme quand elle aide à comprendre, sinon "".`,
    user: (d) => `Pathologie : ${d.pathologie}${d.item ? `\nItem lié dans l'application : ${d.item}` : ""}${d.consigne ? `\nDemande particulière : ${d.consigne}` : ""}`,
  },

  /* ---------- dossier progressif : génération ---------- */
  dossier: {
    max: 6000,
    system: `${REGLES}
Tu crées un dossier clinique progressif type EDN : un seul patient, une histoire qui avance question après question.
7 questions au maximum (6 ou 7). Chaque question peut révéler de nouvelles informations (examen, biologie, imagerie, évolution).
Varie les types :
 - "qrm" : QCM à réponses multiples, 5 propositions, au moins 2 justes ;
 - "qru" : QCM à réponse unique, 5 propositions, une seule juste ;
 - "qroc" : réponse courte (1 à 4 mots) ;
 - "libre" : réponse rédigée courte (2 à 4 éléments attendus) ;
 - "image" : un examen d'imagerie ou un ECG DÉCRIT précisément en texte dans "image", suivi de 5 propositions comme un qrm.
Au moins 3 qrm/qru, au moins 1 qroc, au moins 1 "image".
Format JSON exact :
{
  "titre": "titre court du dossier",
  "contexte": "présentation initiale du patient et du motif de consultation, 3 à 5 phrases",
  "questions": [
    {
      "type": "qrm" | "qru" | "qroc" | "libre" | "image",
      "domaine": "diagnostic" | "examens" | "traitement" | "physiopathologie" | "complications",
      "infos": "nouvelles informations révélées avant cette question, ou chaîne vide",
      "image": "description de l'examen pour le type image, sinon chaîne vide",
      "question": "énoncé",
      "propositions": [ { "t": "proposition", "juste": true } ],
      "reponses": ["réponses acceptées pour qroc, ou éléments attendus pour libre"],
      "explication": "correction en 2 à 4 phrases"
    }
  ],
  "points_cles": ["3 à 5 points à retenir du dossier"]
}
"propositions" est une liste vide pour qroc et libre ; "reponses" est une liste vide pour qrm, qru et image.
"domaine" : la compétence évaluée par la question (diagnostic, examens, traitement, physiopathologie, complications). Couvre au moins 3 domaines différents.`,
    user: (d) => `Item : ${d.item}\nCollège : ${d.college}${d.faiblesses ? `\nPoints faibles de l'étudiant sur cet item, à travailler en priorité : ${d.faiblesses}` : ""}${d.consigne ? `\nDemande particulière : ${d.consigne}` : ""}`,
  },

  /* ---------- dossier progressif : correction ---------- */
  correction: {
    max: 3000,
    system: `${REGLES}
Tu corriges un dossier progressif. Les QCM sont déjà notés par l'application ; tu notes les réponses ouvertes (qroc et libre)
et tu identifies ce que l'étudiant n'a pas compris dans l'ensemble du dossier.
Barème des réponses ouvertes : 1 (juste et complète), 0.5 (partielle), 0 (fausse ou absente). Accepte les synonymes et abréviations usuelles.
Format JSON exact :
{
  "ouvertes": [ { "n": numéro de la question (commence à 1), "points": 1 | 0.5 | 0, "commentaire": "une à deux phrases" } ],
  "a_retravailler": ["2 à 5 notions précises à retravailler, formulées comme des titres courts (ex. « Critères de gravité de l'otite »)"],
  "bilan": "deux phrases sur la performance globale"
}`,
    user: (d) => `Item : ${d.item}\nDossier et réponses de l'étudiant :\n${JSON.stringify(d.dossier)}`,
  },
};

/* Répare les défauts fréquents : retours à la ligne bruts dans une chaîne,
   virgules en trop, guillemets typographiques autour des clés. */
function reparerJSON(t) {
  let out = "", dansChaine = false, echap = false;
  for (const ch of t) {
    if (dansChaine) {
      if (echap) { out += ch; echap = false; continue; }
      if (ch === "\\") { out += ch; echap = true; continue; }
      if (ch === '"') { dansChaine = false; out += ch; continue; }
      if (ch === "\n") { out += "\\n"; continue; }
      if (ch === "\r") continue;
      if (ch === "\t") { out += " "; continue; }
      out += ch;
    } else {
      if (ch === '"') dansChaine = true;
      out += ch;
    }
  }
  return out.replace(/,\s*([}\]])/g, "$1");
}

function extraireJSON(texte) {
  const t = String(texte || "").replace(/```(?:json)?/g, "").trim();
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  const morceau = a >= 0 && b > a ? t.slice(a, b + 1) : t;
  for (const essai of [t, morceau, reparerJSON(morceau)]) {
    try { return JSON.parse(essai); } catch (e) {}
  }
  return null;
}

async function appelClaude(entetes, M, donnees, rappel) {
  const messages = [{ role: "user", content: M.user(donnees || {}) }];
  if (rappel) messages[0].content += "\n\nIMPORTANT : ta réponse précédente n'était pas un JSON valide ou était coupée. Réponds par un JSON strictement valide, plus concis, guillemets droits échappés dans les textes.";
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: entetes,
    body: JSON.stringify({ model: MODELE, max_tokens: M.max, system: M.system, messages }),
  });
  const d = await r.json().catch(() => ({}));
  return { r, d };
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ erreur: "Méthode non autorisée" });
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ erreur: "La clé ANTHROPIC_API_KEY n'est pas définie dans Vercel." });
  }
  if (process.env.CODE_APP && req.headers["x-code-app"] !== process.env.CODE_APP) {
    return res.status(401).json({ erreur: "Code de l'application incorrect." });
  }

  let corps = req.body;
  if (typeof corps === "string") { try { corps = JSON.parse(corps); } catch (e) { corps = {}; } }
  const { mode, donnees } = corps || {};
  /* « consignes » : les instructions viennent de l'application, qui peut ainsi
     changer le format des fiches et des dossiers sans toucher à ce fichier. */
  const M = mode === "consignes"
    ? {
        max: Math.min(Number((donnees || {}).max) || 4000, 8000),
        system: String((donnees || {}).system || "").slice(0, 20000),
        user: (d) => String(d.message || "").slice(0, 40000),
      }
    : MODES[mode];
  if (!M || (mode === "consignes" && !M.system)) return res.status(400).json({ erreur: "Demande inconnue." });

  const entetes = {
    "content-type": "application/json",
    "authorization": `Bearer ${process.env.ANTHROPIC_API_KEY}`,
    "anthropic-version": VERSION_API,
  };
  if (process.env.ANTHROPIC_WORKSPACE_ID) entetes["anthropic-workspace-id"] = process.env.ANTHROPIC_WORKSPACE_ID;

  const debut = Date.now();
  try {
    let { r, d } = await appelClaude(entetes, M, donnees, false);
    if (!r.ok) {
      const msg = (d.error && d.error.message) || `Erreur ${r.status} de l'API`;
      return res.status(r.status === 401 ? 502 : r.status).json({ erreur: msg });
    }
    const lire = (x) => extraireJSON((x.content || []).filter((b) => b.type === "text").map((b) => b.text).join(""));
    let resultat = lire(d);
    /* JSON cassé ou coupé : une seconde tentative si le temps le permet (limite Vercel 60 s) */
    if (!resultat && Date.now() - debut < 25000) {
      const second = await appelClaude(entetes, M, donnees, true);
      if (second.r.ok) { d = second.d; resultat = lire(d); }
    }
    if (!resultat) {
      const coupe = d.stop_reason === "max_tokens";
      return res.status(502).json({ erreur: coupe
        ? "Réponse trop longue, coupée avant la fin. Réessaie (ou ajoute une précision pour cibler le dossier)."
        : "Réponse illisible, réessaie." });
    }
    return res.status(200).json({ resultat, usage: d.usage || null });
  } catch (e) {
    return res.status(502).json({ erreur: "Impossible de joindre l'API : " + (e && e.message ? e.message : e) });
  }
};

module.exports.MODES = MODES;
module.exports.extraireJSON = extraireJSON;
