// Prono Commu : prototype d'appli communautaire de pronostics.
// Deux modes de stockage avec la même interface :
//  - LocalBackend : mode démo, tout est enregistré dans le navigateur (aucun compte partagé)
//  - SupabaseBackend : vrais comptes et données partagées (remplir config.js)

const CFG = window.APP_CONFIG || {};
const SPORTS = { foot: "Foot", nba: "NBA", nhl: "NHL" };
const STATUTS = { en_attente: "En attente", gagne: "Gagné", perdu: "Perdu", rembourse: "Remboursé" };

/* ---------- Outils ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = iso => new Date(iso).toLocaleString("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const ago = iso => {
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  if (m < 1) return "à l'instant"; if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60); if (h < 24) return `il y a ${h} h`;
  return fmt(iso);
};
function couleur(txt) {
  let h = 0; for (const c of String(txt)) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h} 65% 62%)`;
}
const avatar = pseudo => `<span class="av" style="background:${couleur(pseudo)}">${esc(String(pseudo || "?").slice(0, 1).toUpperCase())}</span>`;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 2600);
}
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
async function sha256(txt) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}

/* ---------- Statistiques ---------- */
function gain(p) {
  if (p.statut === "gagne") return p.mise * (p.cote - 1);
  if (p.statut === "perdu") return -p.mise;
  return 0;
}
function stats(pronos) {
  const finis = pronos.filter(p => p.statut !== "en_attente");
  const decides = finis.filter(p => p.statut !== "rembourse");
  const gagnes = decides.filter(p => p.statut === "gagne").length;
  const profit = finis.reduce((s, p) => s + gain(p), 0);
  const mises = finis.reduce((s, p) => s + Number(p.mise), 0);
  return {
    total: pronos.length, finis: finis.length, profit,
    roi: mises ? (100 * profit) / mises : 0,
    reussite: decides.length ? Math.round((100 * gagnes) / decides.length) : null,
  };
}
const signe = v => (v > 0 ? "+" : "") + v.toFixed(2);

/* ---------- Mode démo (navigateur) ---------- */
class LocalBackend {
  demo = true;
  async init() {
    this.db = JSON.parse(localStorage.getItem("pc_db") || "null");
    if (!this.db) {
      this.db = { users: [], pronos: [], comments: [], messages: [] };
      await this.seed();
      this.save();
    }
    const sid = localStorage.getItem("pc_session");
    this.me = this.db.users.find(u => u.id === sid) || null;
  }
  // Démarre avec les vrais pronos du site, publiés par le compte "Pronos du site".
  async seed() {
    this.db.users.push({ id: "site", email: "", pseudo: "Pronos du site", hash: "" });
    try {
      const r = await fetch("../pronos.json?v=" + Date.now());
      const d = await r.json();
      for (const p of d.pronos) {
        if (!SPORTS[p.sport]) continue;
        const statut = { demi_gagne: "gagne", demi_perdu: "perdu" }[p.statut] || p.statut;
        this.db.pronos.push({
          id: uid(), user_id: "site", sport: p.sport, competition: p.competition, match: p.match,
          kickoff: p.date, pari: p.pari, cote: p.cote, mise: p.mise || 1, analyse: p.analyse,
          statut, created_at: d.maj,
        });
      }
    } catch { /* pas de pronos de départ : pas grave */ }
  }
  save() { localStorage.setItem("pc_db", JSON.stringify(this.db)); }
  pseudo(id) { return (this.db.users.find(u => u.id === id) || {}).pseudo || "?"; }
  user() { return this.me && { id: this.me.id, email: this.me.email, pseudo: this.me.pseudo }; }

  async signUp(email, pass, pseudo) {
    email = email.trim().toLowerCase();
    if (this.db.users.some(u => u.email === email)) throw new Error("Un compte existe déjà avec cet e-mail");
    if (this.db.users.some(u => u.pseudo.toLowerCase() === pseudo.toLowerCase())) throw new Error("Ce pseudo est déjà pris");
    const u = { id: uid(), email, pseudo, hash: await sha256(pass) };
    this.db.users.push(u); this.save();
    this.me = u; localStorage.setItem("pc_session", u.id);
  }
  async signIn(email, pass) {
    email = email.trim().toLowerCase();
    const u = this.db.users.find(x => x.email === email);
    if (!u || u.hash !== (await sha256(pass))) throw new Error("E-mail ou mot de passe incorrect");
    this.me = u; localStorage.setItem("pc_session", u.id);
  }
  async signOut() { this.me = null; localStorage.removeItem("pc_session"); }

  async listPronos() {
    return this.db.pronos.map(p => ({ ...p, pseudo: this.pseudo(p.user_id) }));
  }
  async createProno(p) {
    if (!this.me) throw new Error("Connecte-toi d'abord");
    if (new Date(p.kickoff) <= new Date()) throw new Error("Le match a déjà commencé");
    this.db.pronos.push({ ...p, id: uid(), user_id: this.me.id, statut: "en_attente", created_at: new Date().toISOString() });
    this.save();
  }
  async setStatut(id, statut) {
    const p = this.db.pronos.find(x => x.id === id);
    if (!p || p.user_id !== this.me?.id) throw new Error("Action impossible");
    if (new Date() < new Date(p.kickoff)) throw new Error("Résultat possible seulement après le début du match");
    p.statut = statut; this.save();
  }
  async deleteProno(id) {
    const p = this.db.pronos.find(x => x.id === id);
    if (!p || p.user_id !== this.me?.id || new Date(p.kickoff) <= new Date()) throw new Error("Suppression impossible après le début du match");
    this.db.pronos = this.db.pronos.filter(x => x.id !== id);
    this.db.comments = this.db.comments.filter(c => c.prono_id !== id);
    this.save();
  }
  async listComments(pronoId) {
    return this.db.comments.filter(c => c.prono_id === pronoId).map(c => ({ ...c, pseudo: this.pseudo(c.user_id) }));
  }
  async addComment(pronoId, body) {
    if (!this.me) throw new Error("Connecte-toi pour commenter");
    this.db.comments.push({ id: uid(), prono_id: pronoId, user_id: this.me.id, body, created_at: new Date().toISOString() });
    this.save();
  }
  async countComments() {
    const n = {}; for (const c of this.db.comments) n[c.prono_id] = (n[c.prono_id] || 0) + 1; return n;
  }
  async listMessages() {
    return this.db.messages.slice(-100).map(m => ({ ...m, pseudo: this.pseudo(m.user_id) }));
  }
  async sendMessage(body) {
    if (!this.me) throw new Error("Connecte-toi pour écrire");
    this.db.messages.push({ id: uid(), user_id: this.me.id, body, created_at: new Date().toISOString() });
    this.save();
  }
}

/* ---------- Vrais comptes (Supabase) ---------- */
class SupabaseBackend {
  demo = false;
  async init() {
    const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
    this.sb = createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
    await this.refresh();
    this.sb.auth.onAuthStateChange(() => this.refresh().then(() => route()));
  }
  async refresh() {
    const { data } = await this.sb.auth.getSession();
    const u = data.session?.user;
    if (!u) { this.me = null; return; }
    const { data: prof } = await this.sb.from("profiles").select("pseudo").eq("id", u.id).maybeSingle();
    this.me = { id: u.id, email: u.email, pseudo: prof?.pseudo || u.user_metadata?.pseudo || "membre" };
  }
  user() { return this.me; }
  ok({ data, error }) { if (error) throw new Error(traduire(error.message)); return data; }

  async signUp(email, pass, pseudo) {
    const taken = this.ok(await this.sb.from("profiles").select("id").ilike("pseudo", pseudo).limit(1));
    if (taken.length) throw new Error("Ce pseudo est déjà pris");
    const data = this.ok(await this.sb.auth.signUp({ email, password: pass, options: { data: { pseudo } } }));
    if (!data.session) toast("Vérifie ta boîte mail pour confirmer ton compte");
    await this.refresh();
  }
  async signIn(email, pass) { this.ok(await this.sb.auth.signInWithPassword({ email, password: pass })); await this.refresh(); }
  async signOut() { await this.sb.auth.signOut(); this.me = null; }

  async listPronos() {
    const rows = this.ok(await this.sb.from("pronos").select("*, profiles(pseudo)").order("kickoff", { ascending: false }).limit(500));
    return rows.map(r => ({ ...r, cote: Number(r.cote), mise: Number(r.mise), pseudo: r.profiles?.pseudo || "?" }));
  }
  async createProno(p) { this.ok(await this.sb.from("pronos").insert(p)); }
  async setStatut(id, statut) { this.ok(await this.sb.from("pronos").update({ statut }).eq("id", id)); }
  async deleteProno(id) { this.ok(await this.sb.from("pronos").delete().eq("id", id)); }
  async listComments(pronoId) {
    const rows = this.ok(await this.sb.from("comments").select("*, profiles(pseudo)").eq("prono_id", pronoId).order("created_at"));
    return rows.map(r => ({ ...r, pseudo: r.profiles?.pseudo || "?" }));
  }
  async addComment(pronoId, body) { this.ok(await this.sb.from("comments").insert({ prono_id: pronoId, body })); }
  async countComments() {
    const rows = this.ok(await this.sb.from("comments").select("prono_id").limit(5000));
    const n = {}; for (const c of rows) n[c.prono_id] = (n[c.prono_id] || 0) + 1; return n;
  }
  async listMessages() {
    const rows = this.ok(await this.sb.from("messages").select("*, profiles(pseudo)").order("created_at", { ascending: false }).limit(100));
    return rows.reverse().map(r => ({ ...r, pseudo: r.profiles?.pseudo || "?" }));
  }
  async sendMessage(body) { this.ok(await this.sb.from("messages").insert({ body })); }
}
function traduire(m) {
  if (/Invalid login/i.test(m)) return "E-mail ou mot de passe incorrect";
  if (/already registered/i.test(m)) return "Un compte existe déjà avec cet e-mail";
  if (/Password should be/i.test(m)) return "Mot de passe trop court (6 caractères minimum)";
  if (/Email not confirmed/i.test(m)) return "Confirme d'abord ton e-mail (regarde ta boîte mail)";
  return m;
}

/* ---------- Vues ---------- */
let api, vue = "fil", filtreSport = "tous", filtreEtat = "avenir", poll = null;
const ouverts = new Set();

function carteProno(p, me, nbCom) {
  const debut = new Date(p.kickoff) <= new Date();
  const mien = me && me.id === p.user_id;
  let actions = `<button class="lnk" data-act="com" data-id="${esc(p.id)}">💬 ${nbCom || 0} commentaire${nbCom > 1 ? "s" : ""}</button>`;
  if (mien && !debut) actions += `<button class="lnk" data-act="del" data-id="${esc(p.id)}" style="color:var(--bad)">Supprimer</button>`;
  const res = mien && debut && p.statut === "en_attente"
    ? `<div class="actions res"><span class="muted" style="font-size:13px;align-self:center">Résultat :</span>
        <button data-act="st" data-st="gagne" data-id="${esc(p.id)}">✅ Gagné</button>
        <button data-act="st" data-st="perdu" data-id="${esc(p.id)}">❌ Perdu</button>
        <button data-act="st" data-st="rembourse" data-id="${esc(p.id)}">↩️ Remboursé</button></div>` : "";
  return `<div class="card" id="p-${esc(p.id)}">
    <div class="who">${avatar(p.pseudo)}<b>${esc(p.pseudo)}</b><span class="when">${fmt(p.kickoff)}</span></div>
    <div class="match"><span class="tag t-${esc(p.sport)}">${esc(SPORTS[p.sport] || p.sport)} · ${esc(p.competition)}</span><br>${esc(p.match)}</div>
    <div class="pari">👉 ${esc(p.pari)}</div>
    <div class="nums">
      <div><span>Cote</span><b>${Number(p.cote).toFixed(2)}</b></div>
      <div><span>Mise</span><b>${Number(p.mise)} %</b></div>
      ${p.statut !== "en_attente" ? `<div><span>Gain</span><b class="${gain(p) >= 0 ? "up" : "down"}">${signe(gain(p))} u</b></div>` : ""}
      <span class="badge b-${esc(p.statut)}">${STATUTS[p.statut] || esc(p.statut)}</span>
    </div>
    ${p.analyse ? `<div class="analyse">${esc(p.analyse)}</div>` : ""}
    <div class="actions">${actions}</div>${res}
    <div class="comments" id="c-${esc(p.id)}" hidden></div>
  </div>`;
}

async function vueFil() {
  const [pronos, nb] = await Promise.all([api.listPronos(), api.countComments()]);
  const me = api.user();
  let list = pronos.filter(p => filtreSport === "tous" || p.sport === filtreSport);
  list = filtreEtat === "avenir"
    ? list.filter(p => p.statut === "en_attente").sort((a, b) => new Date(a.kickoff) - new Date(b.kickoff))
    : list.filter(p => p.statut !== "en_attente").sort((a, b) => new Date(b.kickoff) - new Date(a.kickoff));
  const chip = (g, v, t, cur) => `<button class="chip ${cur === v ? "on" : ""}" data-${g}="${v}">${t}</button>`;
  $("#vue").innerHTML = `
    <div class="chips">${chip("sport", "tous", "Tous", filtreSport)}${Object.entries(SPORTS).map(([k, v]) => chip("sport", k, v, filtreSport)).join("")}</div>
    <div class="chips">${chip("etat", "avenir", "À venir / en cours", filtreEtat)}${chip("etat", "fini", "Terminés", filtreEtat)}</div>
    ${list.map(p => carteProno(p, me, nb[p.id])).join("") || `<div class="empty">Aucun prono ici pour l'instant.<br>Sois le premier à publier !</div>`}`;
  for (const id of ouverts) if (document.getElementById("c-" + id)) ouvrirCommentaires(id);
}

async function ouvrirCommentaires(id) {
  const box = document.getElementById("c-" + id);
  if (!box) return;
  const coms = await api.listComments(id);
  const me = api.user();
  box.innerHTML = coms.map(c => `<div class="cmt">${avatar(c.pseudo)} <b>${esc(c.pseudo)}</b> <span class="muted" style="font-size:12px">${ago(c.created_at)}</span><br>${esc(c.body)}</div>`).join("") +
    (me ? `<form class="row" data-com="${esc(id)}" style="margin-top:8px"><input name="body" maxlength="500" placeholder="Ton avis sur ce prono…" required><button class="btn small">Envoyer</button></form>`
        : `<p class="muted" style="font-size:13px">Connecte-toi (onglet Profil) pour commenter.</p>`);
  box.hidden = false;
  const btn = document.querySelector(`[data-act="com"][data-id="${CSS.escape(String(id))}"]`);
  if (btn) btn.textContent = `💬 ${coms.length} commentaire${coms.length > 1 ? "s" : ""}`;
}

function formAuth(message) {
  return `
    ${message ? `<p class="muted">${message}</p>` : ""}
    <div class="chips"><button class="chip on" data-auth="in">Connexion</button><button class="chip" data-auth="up">Inscription</button></div>
    <form id="authForm" data-mode="in">
      <div id="champPseudo" hidden><label>Pseudo (3 à 20 caractères)</label><input name="pseudo" minlength="3" maxlength="20" pattern="[A-Za-z0-9_\\-\\.]+" title="Lettres, chiffres, _ - ."></div>
      <label>E-mail</label><input name="email" type="email" autocomplete="email" required>
      <label>Mot de passe</label><input name="pass" type="password" minlength="6" autocomplete="current-password" required>
      <div id="champMajeur" hidden>
        <label class="check"><input type="checkbox" name="majeur"> J'ai 18 ans ou plus. Les paris sportifs sont interdits aux mineurs.</label>
        <label class="check"><input type="checkbox" name="regles"> Je m'engage à publier mes propres pronos, sans spam ni publicité, et à rester respectueux.</label>
      </div>
      <button class="btn" id="authBtn">Se connecter</button>
    </form>`;
}

async function vuePublier() {
  const me = api.user();
  if (!me) { $("#vue").innerHTML = `<h2>Publier un prono</h2>${formAuth("Crée un compte ou connecte-toi pour publier tes pronos.")}`; return; }
  const demain = new Date(Date.now() + 3 * 3600e3);
  demain.setMinutes(0, 0, 0);
  const local = new Date(demain - demain.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  $("#vue").innerHTML = `
    <h2>Publier un prono</h2>
    <form id="pubForm">
      <label>Sport</label>
      <select name="sport">${Object.entries(SPORTS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
      <label>Compétition</label><input name="competition" maxlength="60" placeholder="Premier League, NBA, NHL…" required>
      <label>Match</label><input name="match" maxlength="80" placeholder="Arsenal – Chelsea" required>
      <label>Date et heure du match</label><input name="kickoff" type="datetime-local" value="${local}" required>
      <label>Ton pari</label><input name="pari" maxlength="120" placeholder="Victoire Arsenal, +2,5 buts…" required>
      <div class="row">
        <div style="flex:1"><label>Cote</label><input name="cote" type="number" step="0.01" min="1.01" max="100" inputmode="decimal" required></div>
        <div style="flex:1"><label>Mise (% bankroll)</label>
          <select name="mise">${[0.5, 1, 1.5, 2, 2.5, 3].map(m => `<option ${m === 1 ? "selected" : ""}>${m}</option>`).join("")}</select></div>
      </div>
      <label>Ton analyse (facultatif)</label><textarea name="analyse" maxlength="1500" placeholder="Pourquoi ce pari ? Forme, blessés, stats…"></textarea>
      <div class="note">Une fois publié, ton prono est verrouillé : impossible de le modifier. Tu pourras le supprimer jusqu'au début du match, puis indiquer le résultat.</div>
      <button class="btn">Publier</button>
    </form>`;
}

async function vueClassement() {
  const pronos = await api.listPronos();
  const parUser = {};
  for (const p of pronos) (parUser[p.user_id] ||= { pseudo: p.pseudo, list: [] }).list.push(p);
  const rows = Object.values(parUser).map(u => ({ ...u, ...stats(u.list) })).filter(u => u.finis > 0)
    .sort((a, b) => b.profit - a.profit);
  $("#vue").innerHTML = `
    <h2>Classement</h2>
    <p class="muted" style="font-size:13px">Classé par bénéfice en unités (1 u = 1 % de bankroll), sur les pronos terminés.</p>
    ${rows.map((u, i) => `<div class="card rank"><span class="pos">${i + 1}</span>${avatar(u.pseudo)}<b>${esc(u.pseudo)}</b>
      <div class="stats"><b class="${u.profit >= 0 ? "up" : "down"}">${signe(u.profit)} u</b><br>
      <span class="muted">ROI ${signe(u.roi)} % · ${u.reussite ?? "–"} % réussite · ${u.finis} paris</span></div></div>`).join("")
      || `<div class="empty">Le classement apparaîtra dès que des pronos seront terminés.</div>`}`;
}

async function vueSalon() {
  const me = api.user();
  const msgs = await api.listMessages();
  const enBas = window.innerHeight + window.scrollY >= document.body.scrollHeight - 40;
  $("#vue").innerHTML = `
    <h2>Salon</h2>
    <div class="chat">${msgs.map(m => `<div class="bubble ${me && m.user_id === me.id ? "me" : ""}"><small>${esc(m.pseudo)} · ${ago(m.created_at)}</small>${esc(m.body)}</div>`).join("")
      || `<div class="empty">Personne n'a encore parlé. Lance la discussion !</div>`}</div>
    <div class="composer">${me
      ? `<form class="row" id="chatForm"><input name="body" maxlength="500" placeholder="Écris un message…" autocomplete="off" required><button class="btn small">Envoyer</button></form>`
      : `<button class="btn sec" data-goto="profil" style="margin:0">Connecte-toi pour discuter</button>`}</div>`;
  if (enBas || !vueSalon.vu) window.scrollTo(0, document.body.scrollHeight);
  vueSalon.vu = true;
}

async function vueProfil() {
  const me = api.user();
  const avert = `<div class="note">Les pronos publiés ici sont des avis de membres, pas des conseils garantis. Jeu interdit aux mineurs.
    Jouer comporte des risques : endettement, dépendance… Appelle le 09 74 75 13 13 (Joueurs Info Service, appel non surtaxé).</div>`;
  if (!me) { $("#vue").innerHTML = `<h2>Mon compte</h2>${formAuth()}${api.demo ? demoNote() : ""}${avert}`; return; }
  const mes = (await api.listPronos()).filter(p => p.user_id === me.id).sort((a, b) => new Date(b.kickoff) - new Date(a.kickoff));
  const s = stats(mes);
  $("#vue").innerHTML = `
    <div class="who" style="font-size:16px">${avatar(me.pseudo)}<b style="font-size:20px">${esc(me.pseudo)}</b></div>
    <div class="statgrid">
      <div><b>${s.total}</b><span>Pronos publiés</span></div>
      <div><b>${s.reussite ?? "–"}${s.reussite != null ? " %" : ""}</b><span>Réussite</span></div>
      <div><b class="${s.profit >= 0 ? "up" : "down"}">${signe(s.profit)} u</b><span>Bénéfice</span></div>
      <div><b class="${s.roi >= 0 ? "up" : "down"}">${signe(s.roi)} %</b><span>ROI</span></div>
    </div>
    <h2 style="font-size:16px">Mes pronos</h2>
    ${mes.map(p => carteProno(p, me, 0)).join("") || `<div class="empty">Tu n'as encore rien publié.</div>`}
    <button class="btn sec" id="logout">Se déconnecter</button>
    ${api.demo ? demoNote() : ""}${avert}`;
}
const demoNote = () => `<div class="note"><b>Mode démo :</b> les comptes et messages sont enregistrés seulement sur cet appareil.
  Pour que tout le monde partage les mêmes données, il faut brancher la base Supabase (voir INSTALLATION.md).</div>`;

const VUES = { fil: vueFil, publier: vuePublier, classement: vueClassement, salon: vueSalon, profil: vueProfil };
async function route() {
  const v = location.hash.slice(1);
  vue = VUES[v] ? v : "fil";
  document.querySelectorAll("#tabbar button").forEach(b => b.classList.toggle("on", b.dataset.v === vue));
  clearInterval(poll);
  if (vue === "salon") { vueSalon.vu = false; poll = setInterval(() => vueSalon().catch(() => {}), 5000); }
  try { await VUES[vue](); } catch (e) { $("#vue").innerHTML = `<div class="empty">Erreur : ${esc(e.message)}</div>`; }
}

/* ---------- Événements ---------- */
document.addEventListener("click", async e => {
  const t = e.target.closest("button"); if (!t) return;
  try {
    if (t.dataset.v) { location.hash = t.dataset.v; window.scrollTo(0, 0); return; }
    if (t.dataset.goto) { location.hash = t.dataset.goto; return; }
    if (t.dataset.sport) { filtreSport = t.dataset.sport; return route(); }
    if (t.dataset.etat) { filtreEtat = t.dataset.etat; return route(); }
    if (t.dataset.auth) {
      const up = t.dataset.auth === "up";
      document.querySelectorAll("[data-auth]").forEach(b => b.classList.toggle("on", b === t));
      const f = $("#authForm"); f.dataset.mode = t.dataset.auth;
      $("#champPseudo").hidden = !up; $("#champMajeur").hidden = !up;
      f.pseudo.required = up;
      f.pass.autocomplete = up ? "new-password" : "current-password";
      $("#authBtn").textContent = up ? "Créer mon compte" : "Se connecter";
      return;
    }
    if (t.id === "logout") { await api.signOut(); toast("À bientôt !"); return route(); }
    const act = t.dataset.act, id = t.dataset.id;
    if (act === "com") {
      const box = document.getElementById("c-" + id);
      if (ouverts.has(id)) { ouverts.delete(id); box.hidden = true; } else { ouverts.add(id); await ouvrirCommentaires(id); }
    }
    if (act === "st") { await api.setStatut(id, t.dataset.st); toast("Résultat enregistré"); route(); }
    if (act === "del" && confirm("Supprimer ce prono ?")) { await api.deleteProno(id); toast("Prono supprimé"); route(); }
  } catch (err) { toast(err.message); }
});

document.addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target, btn = f.querySelector("button[type=submit],button:not([type])");
  if (btn) btn.disabled = true;
  try {
    if (f.id === "authForm") {
      if (f.dataset.mode === "up") {
        if (!f.majeur.checked) throw new Error("Il faut avoir 18 ans ou plus");
        if (!f.regles.checked) throw new Error("Accepte les règles de la communauté");
        await api.signUp(f.email.value, f.pass.value, f.pseudo.value.trim());
        toast("Bienvenue " + f.pseudo.value.trim() + " !");
      } else { await api.signIn(f.email.value, f.pass.value); toast("Content de te revoir !"); }
      return route();
    }
    if (f.id === "pubForm") {
      const kickoff = new Date(f.kickoff.value);
      if (!(kickoff > new Date())) throw new Error("Choisis un match qui n'a pas encore commencé");
      await api.createProno({
        sport: f.sport.value, competition: f.competition.value.trim(), match: f.match.value.trim(),
        kickoff: kickoff.toISOString(), pari: f.pari.value.trim(), cote: Number(f.cote.value),
        mise: Number(f.mise.value), analyse: f.analyse.value.trim() || null,
      });
      toast("Prono publié !"); filtreEtat = "avenir"; location.hash = "fil"; return;
    }
    if (f.id === "chatForm") { await api.sendMessage(f.body.value.trim()); f.reset(); await vueSalon(); window.scrollTo(0, document.body.scrollHeight); return; }
    if (f.dataset.com) { const id = f.dataset.com; await api.addComment(id, f.body.value.trim()); await ouvrirCommentaires(id); return; }
  } catch (err) { toast(err.message); }
  finally { if (btn) btn.disabled = false; }
});

window.addEventListener("hashchange", route);

/* ---------- Démarrage ---------- */
(async () => {
  document.title = $("#titre").textContent = CFG.nom || "Prono Commu";
  const reel = CFG.supabaseUrl && CFG.supabaseAnonKey;
  api = reel ? new SupabaseBackend() : new LocalBackend();
  try { await api.init(); }
  catch (e) { console.error(e); toast("Connexion à la base impossible : mode démo"); api = new LocalBackend(); await api.init(); }
  $("#modeDemo").hidden = !api.demo;
  route();
})();
