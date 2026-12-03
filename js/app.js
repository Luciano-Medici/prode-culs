/* =========================================================
   PRODE CULS · interfaz
   ========================================================= */
(function () {
  const C = window.CONFIG, D = window.Datos;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad2 = n => String(n).padStart(2, "0");
  const EQ = C.EQUIPOS;
  const qs = new URLSearchParams(location.search);

  /* ---------- reloj: en demo se puede simular el momento con ?ahora=2026-12-10T20:00 ---------- */
  function ahora() {
    if (D.modo === "demo" && qs.get("ahora")) { const t = Date.parse(qs.get("ahora") + (qs.get("ahora").length <= 16 ? ":00-03:00" : "")); if (!isNaN(t)) return t; }
    return Date.now();
  }
  // cada partido se cierra a la hora en que empieza
  const cerradoP = m => ahora() >= Date.parse(m.inicio);
  const cerrada = j => j.partidos.every(cerradoP);

  /* ---------- estado del borrador (queda en el celular hasta enviar) ---------- */
  const KEY = "prode-culs-borrador";
  const st = { i: 0, p: {}, a: {}, f: { nombre: "", apellido: "", dni: "", mail: "", ig: "", club: "", sigo: false, acepto: false, promos: false }, enviada: false, dniEnviado: "", origen: "" };
  try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s) Object.assign(st, s); } catch (e) {}
  st.rev = st.rev || {}; // preguntas ya corregidas (se tocó Siguiente después de responder)
  if (qs.get("origen")) st.origen = qs.get("origen").slice(0, 30);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

  /* ---------- pantallas del prode ---------- */
  const S = [{ id: "portada" }, { id: "reglas" }];
  C.JORNADAS.forEach((j, i) => { S.push({ id: "j" + j.n, k: "j", j }); if (C.HISTORIAS[i]) S.push({ id: "h" + C.HISTORIAS[i].n, k: "h", h: C.HISTORIAS[i] }); });
  S.push({ id: "registro" }, { id: "final" });
  const idx = id => S.findIndex(s => s.id === id);

  const tags = a => `<div class="tags"><span class="tag"><b>${a}</b><span>culs →</span></span><span class="tag"><span>prode culs →</span></span></div>`;
  const boxes = (t, c, extra) => `<div class="boxes ${c} ${extra || ""}">${t.map(x => `<span>${x}</span>`).join("")}</div>`;
  const hero = (img, alt, foco) => `<img class="photo" src="img/${img}.jpg" alt="${esc(alt || "")}"${foco ? ` style="object-position:${foco}"` : ""}>`;

  function completo(m) { const p = st.p[m.id]; return p && p.l != null && p.v != null && p.c; }
  function abiertos() { return C.JORNADAS.flatMap(j => j.partidos).filter(m => !cerradoP(m)); }
  function faltantes() { return C.JORNADAS.filter(j => j.partidos.some(m => !cerradoP(m) && !completo(m))); }
  // una pregunta está completa cuando tiene la respuesta correcta marcada
  const bien = h => !h.correcta || st.a["h" + h.n] === h.correcta;
  function sinResponder() { return C.HISTORIAS.filter(h => !st.a["h" + h.n] || !bien(h)); }

  function predText(m, p) {
    if (!p || p.l == null || p.v == null) return "Cargá el resultado para ver tu pronóstico.";
    const who = p.l > p.v ? `Gana <b>${EQ[m.local]}</b>` : p.l < p.v ? `Gana <b>${EQ[m.visita]}</b>` : "<b>Empate</b>";
    const q = p.c ? (p.c === "0" ? ", sin goles" : `, primer gol en el <b>${p.c}º cuarto</b>`) : ". Falta el cuarto del primer gol";
    return `${who} ${p.l}–${p.v}${q}.`.replace("..", ".");
  }

  /* ----- portada ----- */
  function vPortada() {
    const env = st.enviada;
    return `<div class="cover"><div class="hero" data-trama="0.38">${hero("cover", "Jugadora con palo CULS al hombro")}${tags("00")}
      <div class="titular">
        ${boxes(["Ganá un año", "de sponsoreo/"], "naranja")}
        ${boxes(["Acertá el", "juego."], "naranja", "b2")}
      </div>
      <div class="meta"><div class="marca"><span class="logo" role="img" aria-label="CULS"></span><small>PRODE</small></div><span class="sub">${C.EVENTO}<br>${C.SEDE} ${C.FECHAS}</span></div></div>
      <div class="foot">
        <div class="just">Pronosticá los partidos. Conocé la marca. <span class="hl">Acertá el juego.</span></div>
        ${env ? `<a class="cta" href="#/mi-prode">Ver mi prode <span>→</span></a>` : `<button class="cta naranja" type="button" data-go="1">${st.i > 1 ? "Seguir mi prode" : "Jugá al prode"} <span>→</span></button>`}
        <div class="alt"><a class="link" href="#/tablas">Ver las tablas</a><a class="link" href="#/mi-prode">Ya jugué</a></div>
      </div></div>`;
  }

  /* ----- reglas ----- */
  function vReglas() {
    const P = C.PUNTOS;
    return `<div class="rules"><div class="hero" data-trama="0.33">${hero("rules")}${tags("01")}${boxes(["Cómo se", "juega."], "claro")}</div>
     <div class="pad"><h3 class="sec">Puntos por partido</h3>
     <div class="ptable">
      <div><span>Acertás quién gana o si empatan<small>El resultado de los 60 minutos, sin shoot-out</small></span><strong>${P.ganador}</strong></div>
      <div><span>Resultado exacto<small>Se suma al punto anterior</small></span><strong>+${P.exacto}</strong></div>
      <div><span>Cuarto del primer gol<small>1º, 2º, 3º, 4º o sin goles</small></span><strong>+${P.cuarto}</strong></div>
      <div><span>Jornada perfecta<small>Los dos resultados exactos del día</small></span><strong>+${P.jornadaPerfecta}</strong></div>
     </div>
     <h3 class="sec">Premios</h3>
     <div class="prizes">
      <div class="prize"><span class="n"></span><div><h4>Premio del día</h4><p>Se sortea a través de nuestras redes sociales entre quienes hagan ${C.SORTEO_MIN_PUNTOS} puntos o más en la jornada.</p></div></div>
      <div class="prize big"><span class="n"></span><div><h4>Año deportivo 2027 sponsoreado</h4><p>Para quien termine primero en la tabla general.</p></div></div>
     </div>
     <p class="note-s">Cargás todo el prode de una vez y lo enviás con tus datos. Una vez enviado no se puede cambiar.</p>
     <p class="note-s">Cada partido se cierra a la hora en que empieza. Si te sumás con el torneo empezado, los partidos que ya cerraron quedan bloqueados y suman 0.</p>
     <p class="note-s">Las preguntas sobre CULS no suman puntos, pero son obligatorias para enviar el prode.</p>
     <p class="note-s">Todo el detalle está en las <a href="bases.html" target="_blank" rel="noopener">bases y condiciones</a>.</p>
     </div></div>`;
  }

  /* ----- jornada ----- */
  function vJornada(j) {
    const ms = j.partidos.map(m => {
      const cerr = cerradoP(m), off = cerr || st.enviada;
      const p = st.p[m.id] || {}; const v = k => p[k] == null ? "–" : p[k];
      const dis = off ? "disabled" : "";
      return `<div class="match ${off ? "locked" : ""}"><div class="top"><span class="cat">${m.cat}</span><span class="time">${cerr ? "Cerrado" : "Cierra " + m.hora + " h"}</span></div>
       <div class="score">
        <div class="team"><b>${m.local}</b>${EQ[m.local]}</div>
        <div class="step"><button type="button" data-st="${m.id}|l|-1" ${dis} aria-label="Restar gol ${EQ[m.local]}">−</button><output class="${p.l == null ? "empty" : ""}">${v("l")}</output><button type="button" data-st="${m.id}|l|1" ${dis} aria-label="Sumar gol ${EQ[m.local]}">+</button></div>
        <div class="dash">:</div>
        <div class="step"><button type="button" data-st="${m.id}|v|-1" ${dis} aria-label="Restar gol ${EQ[m.visita]}">−</button><output class="${p.v == null ? "empty" : ""}">${v("v")}</output><button type="button" data-st="${m.id}|v|1" ${dis} aria-label="Sumar gol ${EQ[m.visita]}">+</button></div>
        <div class="team r"><b>${m.visita}</b>${EQ[m.visita]}</div>
       </div>
       <div class="q"><div class="lbl"><span>¿En qué cuarto llega el primer gol?</span><span>+${C.PUNTOS.cuarto}</span></div>
        <div class="qchips" role="group" aria-label="Cuarto del primer gol">${["1", "2", "3", "4", "0"].map(q => `<button type="button" data-q="${m.id}|${q}" ${dis} aria-pressed="${p.c === q}">${q === "0" ? "Sin gol" : q + "º"}</button>`).join("")}</div></div>
       <div class="pick">${cerr ? "Este partido ya empezó: no se puede pronosticar." : predText(m, p)}</div></div>`;
    }).join("");
    const abiertosJ = j.partidos.filter(m => !cerradoP(m)), done = abiertosJ.every(completo);
    const foot = st.enviada ? '<span class="chip ok">Prode enviado</span>'
      : !abiertosJ.length ? '<span class="chip lock">Jornada cerrada</span> Suma 0 puntos para quien se sumó después.'
      : done ? '<span class="chip ok">Jornada cargada</span>' : "Cargá los partidos abiertos para poder enviar el prode.";
    return `<div class="jhero hero"${j.trama === 0 ? "" : ` data-trama="${j.trama || 0.36}"`}>${hero(j.img, "", j.foco)}${tags(pad2(j.n) + "/" + pad2(C.JORNADAS.length))}
     <div class="num"><span class="sym"></span><span>Jornada ${pad2(j.n)}</span></div>${boxes(j.titulo, j.color)}</div>
     <div class="jmeta"><span>${j.fecha}</span>${cerrada(j) ? '<span class="close off">Cerrada</span>' : '<span class="close">Cada partido cierra cuando empieza</span>'}</div>
     ${ms}<div class="jfoot">${foot}</div>`;
  }

  /* ----- historia ----- */
  function vHistoria(h) {
    const a = st.a["h" + h.n];
    const lines = h.lineas ? `<div class="txt">${h.lineas.map(l => `<div class="just">${l[1] ? `<span class="hl">${l[0]}</span>` : l[0]}</div>`).join("")}</div>` : "";
    const feat = h.logo ? `<div class="feat"><span class="logo" role="img" aria-label="Logo CULS"></span><div class="cap">Bloques con bordes redondeados y contraformas que separan las letras.</div></div>` : "";
    const mats = h.materiales ? `<div class="mats">${h.materiales.map(m => `<div><b>${m[0]}</b><span>${m[1]}</span></div>`).join("")}</div><div class="models">${h.modelos.map(m => `<div><b>${m[0]}</b>${m[1]}</div>`).join("")}</div>` : "";
    return `<div class="story"><div class="shero hero">${hero(h.img, "", h.foco)}${tags("H" + h.n)}${boxes(h.titulo, h.color)}</div>
     <div class="chap"><span>Historia ${pad2(h.n)}</span><span>${h.cap}</span></div>
     ${lines}${h.bajada ? `<div class="txt"><p class="lead">${h.bajada}</p></div>` : ""}${feat}${mats}
     <div class="quiz"><div class="h"><span class="sym"></span>Pregunta CULS</div><p class="qq">${h.pregunta}</p>
      <div class="opts${h.opciones.some(o => o.length > 32) ? " largas" : ""}" role="group" aria-label="${esc(h.pregunta)}">${h.opciones.map((o, k) => { const rev = st.rev["h" + h.n] && h.correcta && !st.enviada;
        const cls = rev ? (o === h.correcta && a !== h.correcta ? "correcta" : a === o ? (o === h.correcta ? "bien" : "mal") : "") : "";
        return `<button type="button" class="${cls}" data-a="h${h.n}|${k}" ${st.enviada ? "disabled" : ""} aria-pressed="${a === o}">${o}</button>`; }).join("")}</div>
      ${msgPregunta(h, a)}</div></div>`;
  }

  function msgPregunta(h, a) {
    const id = "h" + h.n;
    if (!a) return `<div class="saved">Elegí una opción y tocá Siguiente.</div>`;
    if (st.enviada || !h.correcta) return `<div class="saved">Respuesta guardada.</div>`;
    if (!st.rev[id]) return `<div class="saved">Tocá Siguiente para ver si acertaste.</div>`;
    if (a === h.correcta) return `<div class="saved dato ok"><b>¡Correcta!</b>${h.alResponder ? " " + h.alResponder : ""}</div>`;
    return `<div class="saved dato no${st.insistio === id ? " sacudir" : ""}"><b>Casi.</b> La respuesta correcta es «${h.correcta}». Tocala para seguir.</div>`;
  }

  // En las historias, el primer Siguiente corrige la pregunta; si está mal, no deja avanzar hasta marcar la correcta.
  function avanzar() {
    const s = S[st.i];
    if (s && s.k === "h" && !st.enviada && s.h.correcta) {
      const id = "h" + s.h.n, a = st.a[id];
      if (a && !st.rev[id]) { st.rev[id] = true; st.insistio = null; render(true); return; }
      if (a && a !== s.h.correcta) { st.insistio = id; render(true); setTimeout(() => { st.insistio = null; }, 0); return; }
    }
    go(st.i + 1);
  }

  /* ----- registro ----- */
  function vRegistro() {
    const f = st.f, ab = abiertos(), cargados = ab.filter(completo).length, pq = C.HISTORIAS.filter(h => st.a["h" + h.n]).length;
    const falt = faltantes(); const sinResp = sinResponder();
    const miss = (falt.length || sinResp.length) ? `<div class="missing"><b>Te falta completar algunas pantallas.</b> Tocá cada una para terminarla:<ul>${falt.map(j => `<li><button type="button" data-go="${idx("j" + j.n)}">Jornada ${j.n}</button></li>`).join("")}${sinResp.map(h => `<li><button type="button" data-go="${idx("h" + h.n)}">Pregunta ${h.n}</button></li>`).join("")}</ul></div>` : "";
    return `<div class="hero reg" data-trama="0.34">${hero("registro")}${tags("✓")}${boxes(["Último", "paso/"], "claro")}</div>
     <form class="form" id="frm" novalidate>
      <div class="summary"><div><b>${cargados}/${ab.length}</b>Partidos</div><div><b>${pq}/${C.HISTORIAS.length}</b>Preguntas</div><div><b>${C.JORNADAS.filter(j => !cerrada(j)).length}</b>Jornadas</div></div>
      ${miss}
      <div class="row2">
       <div class="field"><label for="f-nombre">Nombre</label><input id="f-nombre" autocomplete="given-name" value="${esc(f.nombre)}"></div>
       <div class="field"><label for="f-apellido">Apellido</label><input id="f-apellido" autocomplete="family-name" value="${esc(f.apellido)}"></div>
      </div>
      <div class="field"><label for="f-dni">DNI o pasaporte</label><input id="f-dni" autocomplete="off" autocapitalize="characters" value="${esc(f.dni)}" placeholder="DNI sin puntos o número de pasaporte"></div>
      <div class="field"><label for="f-mail">Mail</label><input id="f-mail" type="email" inputmode="email" autocomplete="email" value="${esc(f.mail)}" placeholder="Para avisarte si ganás"></div>
      <div class="field"><label for="f-club">Club en el que jugás</label><input id="f-club" autocomplete="off" value="${esc(f.club || "")}" placeholder="Tu club o equipo de hockey"></div>
      <div class="field"><label for="f-ig">Instagram</label><input id="f-ig" autocomplete="off" autocapitalize="off" value="${esc(f.ig)}" placeholder="@usuario"></div>
      <label class="check"><input id="f-sigo" type="checkbox" ${f.sigo ? "checked" : ""}><span>Sigo a <a href="https://instagram.com/${C.INSTAGRAM}" target="_blank" rel="noopener"><b>@${C.INSTAGRAM}</b></a> en Instagram.<small class="sub-c">Es obligatorio para participar.</small></span></label>
      <label class="check"><input id="f-acepto" type="checkbox" ${f.acepto ? "checked" : ""}><span>Acepto las <a href="bases.html" target="_blank" rel="noopener">bases y condiciones</a>. Participación gratuita, sin obligación de compra.</span></label>
      <label class="check"><input id="f-promos" type="checkbox" ${f.promos ? "checked" : ""}><span>Acepto recibir promociones y novedades de CULS por mail.</span></label>
      <div class="err" id="err" role="alert"></div>
      <button class="cta" type="submit" id="send">ENVIAR MI PRODE <span>→</span></button>
     </form>`;
  }

  /* ----- final ----- */
  function vFinal() {
    return `<div class="fin"><div class="hero" data-trama="0.4">${hero("fin")}${tags("FIN")}${boxes(["Ya estás", "jugando/"], "verde")}</div>
     <div class="pad">
      <div class="eyebrow">Prode enviado</div>
      <div class="notice">Tu prode quedó guardado con el documento ${esc(st.dniEnviado)}. Ya no se puede modificar.<br><br>Después de cada jornada se actualizan las tablas. El premio del día se sortea a través de nuestras redes entre quienes hagan ${C.SORTEO_MIN_PUNTOS} puntos o más en la jornada, y quien termine primero en la tabla general gana el año deportivo 2027 sponsoreado por CULS.</div>
      <a class="notice web" href="${C.WEB}" target="_blank" rel="noopener"><b>Conocé todo CULS.</b><br>Visitá nuestro sitio web: <span class="u">${C.WEB.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span> →</a>
      <div class="notice stand"><b>Visitanos en el stand.</b><br>Estamos al lado de la cancha de hockey del Kempes.</div>
      <div class="btns">
       <a class="cta" href="#/tablas">Ver las tablas <span>→</span></a>
       <a class="cta dark" href="#/mi-prode">Ver mi prode <span>→</span></a>
       <a class="link" href="https://instagram.com/${C.INSTAGRAM}" target="_blank" rel="noopener">Seguí los resultados en @${C.INSTAGRAM}</a>
      </div>
     </div></div>`;
  }

  /* ---------- vistas fuera del prode ---------- */
  const T = { tab: "dia", jornada: null, data: null, res: null };

  async function vTablas() {
    const res = await D.resultados();
    const jugadas = C.JORNADAS.filter(j => j.partidos.every(p => res[p.id])).map(j => j.n);
    if (T.jornada == null || !jugadas.includes(T.jornada)) T.jornada = jugadas[jugadas.length - 1] || null;
    const rk = T.tab === "general" ? await D.ranking(null) : (T.jornada ? await D.ranking(T.jornada) : []);
    // quién queda marcado: en la general, el primero; en el día, quienes entran al sorteo
    const maxDia = rk.length ? rk[0].pts : 0;
    const umbral = maxDia >= C.SORTEO_MIN_PUNTOS ? C.SORTEO_MIN_PUNTOS : maxDia;
    const marcado = r => T.tab === "general" ? r.pos <= C.TOP_SPONSOREO : (r.pts > 0 && r.pts >= umbral);
    const TOP = rk.filter(marcado).length;
    rk.forEach(r => { r.propia = !!(st.miId && r.id === st.miId); });
    const visibles = rk.slice(0, 30); const yo = rk.find(r => r.propia);
    const fila = r => `<div class="r ${marcado(r) ? "top" : ""} ${r.propia ? "me" : ""}"><span class="pos">${r.pos}</span><span class="nm">${esc(r.nombre)}${r.propia ? " (vos)" : ""}</span><span class="pt">${r.pts}</span></div>`;
    let body;
    if (!jugadas.length) body = `<div class="empty-s">Todavía no se jugó ninguna jornada.<br>La tabla se actualiza después de cada partido.</div>`;
    else {
      body = `<div class="rank">${visibles.map((r, i) => (i === TOP && TOP > 0 ? `<div class="cut">${T.tab === "general" ? "Arriba: gana el año de sponsoreo" : "Hasta acá: entran al sorteo del día"}</div>` : "") + fila(r)).join("")}
        ${yo && yo.pos > 30 ? `<div class="cut">Tu puesto</div>${fila(yo)}` : ""}</div>`;
    }
    const info = T.tab === "general"
      ? `Suma de todas las jornadas jugadas. Quien termine primero gana el año deportivo 2027 sponsoreado por CULS. Si hay empate, gana quien tenga más resultados exactos, después la menor diferencia de goles y, por último, quien envió su prode antes.`
      : `Puntos de la jornada ${T.jornada || ""}. ${maxDia >= C.SORTEO_MIN_PUNTOS ? `Entran al sorteo del día quienes hicieron ${C.SORTEO_MIN_PUNTOS} puntos o más.` : "Nadie llegó a " + C.SORTEO_MIN_PUNTOS + " puntos: entran al sorteo quienes hicieron el puntaje más alto."}`;
    return `<div class="thead">${boxes(["Las", "tablas/"], "inv")}
      <div class="tabs" role="group" aria-label="Tabla"><button type="button" data-tab="dia" aria-pressed="${T.tab === "dia"}">Del día</button><button type="button" data-tab="general" aria-pressed="${T.tab === "general"}">General</button></div></div>
      ${T.tab === "dia" ? `<div class="days" role="group" aria-label="Jornada">${C.JORNADAS.map(j => `<button type="button" data-day="${j.n}" ${jugadas.includes(j.n) ? "" : "disabled"} aria-pressed="${T.jornada === j.n}">J${j.n} ${j.fecha.split(" ")[1]}</button>`).join("")}</div>` : ""}
      ${jugadas.length ? `<div class="tinfo">${info}</div>` : ""}${body}`;
  }

  const M = { dni: "", mail: "", out: null, err: "" };
  function vMi() {
    const r = M.out;
    let res = "";
    if (r) {
      const c = r.cartilla, R = r.res;
      const jor = C.JORNADAS.map(j => {
        const pj = D.puntosJornada(c.pronos, R, j.n);
        const participa = j.partidos.some(p => c.pronos[p.id]);
        const est = !participa ? "No participó" : pj == null ? "Por jugar" : pj + " pts";
        const filas = j.partidos.map(m => {
          const pr = c.pronos[m.id], rr = R[m.id], s = D.puntosPartido(pr, rr);
          const cuarto = x => x === "0" ? "sin gol" : x + "º cuarto";
          return `<div class="mp"><span>${m.local} ${pr ? pr.l + "–" + pr.v : "sin pronóstico"} ${m.visita}${pr ? `<small>Primer gol: ${cuarto(pr.c)}</small>` : ""}${rr ? `<small>Resultado: ${rr.l}–${rr.v}, primer gol ${cuarto(rr.c)}</small>` : ""}</span><span class="p">${rr ? s.pts : ""}</span></div>`;
        }).join("");
        return `<div class="mj"><h4>Jornada ${j.n} <span>${est}</span></h4>${filas}</div>`;
      }).join("");
      res = `<div class="me-head"><div><b>${r.posicion.pts}</b>Puntos</div><div><b>${r.posicion.pos}º</b>de ${r.total}</div><div><b>${r.posicion.jugadas}</b>Jornadas</div></div>
        <p class="note-s">${esc(c.nombre)} ${esc(c.apellido)}</p>${jor}`;
    }
    return `<div class="thead">${boxes(["Mi", "prode/"], "inv")}</div>
     <div class="pad">
      <form class="form" id="frmMi" novalidate style="padding:0">
       <div class="field"><label for="m-dni">DNI o pasaporte</label><input id="m-dni" autocapitalize="characters" value="${esc(M.dni || st.dniEnviado)}" placeholder="El mismo que cargaste en el prode"></div>
       <div class="field"><label for="m-mail">Mail con el que te anotaste</label><input id="m-mail" type="email" inputmode="email" value="${esc(M.mail || (st.enviada ? st.f.mail : ""))}"></div>
       <div class="err" role="alert">${esc(M.err)}</div>
       <button class="cta dark" type="submit">Consultar <span>→</span></button>
       ${D.modo === "demo" ? `<p class="note-s">Versión de muestra: probá con el documento 30000000 para ver un prode de ejemplo.</p>` : ""}
      </form>
      ${res}
     </div>`;
  }

  /* ---------- efecto trama del manual sobre las fotos ---------- */
  function trama(h) {
    const frac = parseFloat(h.dataset.trama); const img = h.querySelector("img.photo"); if (!img) return;
    const draw = () => {
      const W = h.clientWidth, H = h.clientHeight; if (!W || !H || !img.naturalWidth) return; const w = Math.round(W * frac);
      let c = h.querySelector("canvas"); if (!c) { c = document.createElement("canvas"); img.after(c); }
      const dpr = Math.min(2, window.devicePixelRatio || 1); c.width = w * dpr; c.height = H * dpr; c.style.width = w + "px";
      const x = c.getContext("2d"); x.scale(dpr, dpr);
      const o = document.createElement("canvas"); o.width = W; o.height = H; const ox = o.getContext("2d");
      const r = Math.max(W / img.naturalWidth, H / img.naturalHeight), iw = img.naturalWidth * r, ih = img.naturalHeight * r;
      const pos = (img.style.objectPosition || "50% 50%").split(" ").map(v => parseFloat(v) / 100);
      ox.drawImage(img, (W - iw) * (isNaN(pos[0]) ? .5 : pos[0]), (H - ih) * (isNaN(pos[1]) ? .5 : pos[1]), iw, ih); let data; try { data = ox.getImageData(0, 0, w, H).data; } catch (e) { return; }
      x.fillStyle = "#2A2B28"; x.fillRect(0, 0, w, H);
      const step = 8;
      for (let yy = step / 2; yy < H; yy += step) for (let xx = step / 2; xx < w; xx += step) {
        const i = (Math.floor(yy) * w + Math.floor(xx)) * 4; const L = (data[i] * .3 + data[i + 1] * .59 + data[i + 2] * .11) / 255;
        if (L < .18) continue; const k = Math.min(1, (L - .18) / .6);
        x.fillStyle = `rgba(223,224,222,${.25 + .65 * k})`; x.beginPath(); x.arc(xx, yy, .7 + 1.6 * k, 0, 7); x.fill();
        if (k > .55) { x.strokeStyle = `rgba(223,224,222,${.5 * k})`; x.lineWidth = .6; x.beginPath(); x.arc(xx, yy, 3.4, 0, 7); x.stroke(); }
      }
    };
    if (img.complete) draw(); else img.addEventListener("load", draw, { once: true });
  }

  /* ---------- render ---------- */
  function ruta() { const h = location.hash.replace(/^#\/?/, ""); return h === "tablas" ? "tablas" : (h === "mi-prode" || h === "mi-cartilla") ? "mi" : "cartilla"; }

  async function render(keep) {
    const r = ruta(); const v = $("#view"); const y = window.scrollY;
    let html = "";
    if (r === "cartilla") {
      if (st.enviada && S[st.i].id === "registro") st.i = idx("final");
      const s = S[st.i];
      html = s.id === "portada" ? vPortada() : s.id === "reglas" ? vReglas() : s.k === "j" ? vJornada(s.j) : s.k === "h" ? vHistoria(s.h) : s.id === "registro" ? vRegistro() : vFinal();
    } else if (r === "tablas") {
      try { html = await vTablas(); }
      catch (e) { html = `<div class="thead">${boxes(["Las", "tablas/"], "inv")}</div><div class="empty-s">No pudimos cargar las tablas.<br><button class="link" type="button" data-retry>Probar de nuevo</button></div>`; }
    }
    else html = vMi();
    v.innerHTML = html;
    v.querySelectorAll("[data-trama]").forEach(trama);
    window.scrollTo(0, keep ? y : 0);
    nav(r); save();
  }

  function nav(r) {
    const nb = $("#navbar");
    if (r !== "cartilla") {
      nb.hidden = false;
      nb.innerHTML = `<button type="button" data-home>← Prode</button><div class="prog"></div><button type="button" class="next" data-route="${r === "tablas" ? "mi-prode" : "tablas"}">${r === "tablas" ? "Mi prode" : "Tablas"} →</button>`;
      return;
    }
    const s = S[st.i];
    nb.hidden = s.id === "portada" || s.id === "final";
    nb.innerHTML = `<button id="prev" type="button" aria-label="Pantalla anterior">← Atrás</button>
      <div class="prog" aria-hidden="true">${S.slice(1, -1).map((x, i) => `<i class="${i + 1 <= st.i ? "on" : ""} ${x.k === "j" ? "j" : ""}"></i>`).join("")}</div>
      ${s.id === "registro" || s.id === "reglas" ? "" : `<button class="skip" type="button" data-go="${idx(st.enviada ? "final" : "registro")}">Ir al final</button>`}
      ${s.id === "registro" ? "" : `<button id="next" class="next" type="button">${s.k === "h" && !st.enviada && s.h.correcta && st.a["h" + s.h.n] && !st.rev["h" + s.h.n] ? "Comprobar" : "Siguiente"} →</button>`}`;
    if (st.enviada && S[st.i + 1] && S[st.i + 1].id === "registro") { const n = $("#next"); if (n) n.textContent = "Listo →"; }
  }

  function go(i) {
    st.i = Math.max(0, Math.min(S.length - 1, i));
    if (st.enviada && S[st.i].id === "registro") st.i = idx("final");
    if (ruta() !== "cartilla") { location.hash = "#/"; return; }
    render();
  }

  /* ---------- eventos ---------- */
  document.addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.hasAttribute("data-home")) { st.i = 0; location.hash = "#/"; return; }
    if (t.hasAttribute("data-retry")) { render(); return; }
    if (t.dataset.route) { location.hash = "#/" + t.dataset.route; return; }
    if (t.dataset.go != null) { go(+t.dataset.go); return; }
    if (t.id === "prev") { go(st.i - 1); return; }
    if (t.id === "next") { avanzar(); return; }
    if (t.dataset.tab) { T.tab = t.dataset.tab; render(true); return; }
    if (t.dataset.day) { T.jornada = +t.dataset.day; render(true); return; }
    if (st.enviada) return;
    if (t.dataset.st) {
      const [id, k, d] = t.dataset.st.split("|"); const p = st.p[id] || (st.p[id] = {});
      let v = p[k] == null ? (+d > 0 ? 1 : 0) : p[k] + (+d); p[k] = Math.max(0, Math.min(15, v));
      const o = k === "l" ? "v" : "l"; if (p[o] == null) p[o] = 0;
      if (p.l + p.v === 0 && !p.c) p.c = "0"; if (p.l + p.v > 0 && p.c === "0") p.c = null;
      render(true); return;
    }
    if (t.dataset.q) { const [id, q] = t.dataset.q.split("|"); const p = st.p[id] || (st.p[id] = {}); p.c = q; if (q === "0") { p.l = 0; p.v = 0; } else if (p.l == null) { p.l = p.l ?? 0; p.v = p.v ?? 0; } render(true); return; }
    if (t.dataset.a) { const [id, k] = t.dataset.a.split("|"); const h = C.HISTORIAS.find(x => "h" + x.n === id); st.a[id] = h.opciones[+k]; render(true); return; }
  });

  const MAP = { "f-nombre": "nombre", "f-apellido": "apellido", "f-dni": "dni", "f-mail": "mail", "f-ig": "ig", "f-club": "club" };
  document.addEventListener("input", e => { const k = MAP[e.target.id]; if (k) { st.f[k] = e.target.value; e.target.removeAttribute("aria-invalid"); save(); } });
  document.addEventListener("change", e => { if (e.target.id === "f-sigo") st.f.sigo = e.target.checked; if (e.target.id === "f-acepto") st.f.acepto = e.target.checked; if (e.target.id === "f-promos") st.f.promos = e.target.checked; save(); });

  const limpiarDni = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const docOk = d => /^[A-Z0-9]{6,15}$/.test(d);
  const limpiarIg = s => String(s || "").trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/\/.*$/, "");

  document.addEventListener("submit", async e => {
    e.preventDefault();
    if (e.target.id === "frmMi") {
      M.dni = limpiarDni($("#m-dni").value); M.mail = $("#m-mail").value.trim(); M.err = ""; M.out = null;
      if (!docOk(M.dni)) { M.err = "Revisá el documento: DNI sin puntos o número de pasaporte."; render(true); return; }
      const r = await D.buscar(M.dni, M.mail);
      if (!r.ok) M.err = r.error === "red" ? "No pudimos conectarnos. Revisá tu conexión y probá de nuevo." : "No encontramos un prode con ese documento y ese mail.";
      else M.out = { ...r, res: await D.resultados() };
      render(true); return;
    }
    if (e.target.id !== "frm") return;
    const f = st.f, err = $("#err");
    const marcar = (id, msg) => { const el = $("#" + id); if (el) { el.setAttribute("aria-invalid", "true"); el.focus(); } err.textContent = msg; };
    if (faltantes().length) { err.textContent = "Completá todos los partidos abiertos antes de enviar."; return; }
    if (sinResponder().length) { err.textContent = "Respondé correctamente todas las preguntas sobre CULS antes de enviar: son obligatorias."; return; }
    if (!f.nombre.trim()) return marcar("f-nombre", "Falta tu nombre.");
    if (!f.apellido.trim()) return marcar("f-apellido", "Falta tu apellido.");
    const dni = limpiarDni(f.dni); if (!docOk(dni)) return marcar("f-dni", "Revisá el documento: DNI sin puntos o número de pasaporte.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.mail.trim())) return marcar("f-mail", "Revisá el mail: tiene que tener formato nombre@dominio.com.");
    const ig = limpiarIg(f.ig); if (!/^[A-Za-z0-9._]{1,30}$/.test(ig)) return marcar("f-ig", "Revisá tu usuario de Instagram.");
    if (C.EXIGIR_SEGUIR && !f.sigo) { err.textContent = `Para participar tenés que seguir a @${C.INSTAGRAM} y tildar la casilla.`; return; }
    if (!f.acepto) { err.textContent = "Para participar tenés que aceptar las bases y condiciones."; return; }

    const pronos = {}; abiertos().forEach(m => { const p = st.p[m.id]; pronos[m.id] = { l: p.l, v: p.v, c: p.c }; });
    const btn = $("#send"); btn.disabled = true; btn.firstChild.textContent = "ENVIANDO… ";
    const r = await D.enviarCartilla({ nombre: f.nombre.trim(), apellido: f.apellido.trim(), dni, mail: f.mail.trim().toLowerCase(), ig, club: (f.club || "").trim().slice(0, 80), promos: !!f.promos, sigo: f.sigo, acepto: f.acepto, origen: st.origen || "directo", pronos, resp: { ...st.a } });
    if (!r.ok) {
      btn.disabled = false; btn.firstChild.textContent = "ENVIAR MI PRODE ";
      err.innerHTML = r.error === "dni" ? `Ya hay un prode enviado con ese documento. Si es el tuyo, consultalo en <a href="#/mi-prode">Mi prode</a>.`
        : r.error === "datos" ? "Revisá tus datos: alguno no tiene el formato correcto." : "No se pudo enviar. Revisá tu conexión y probá de nuevo.";
      return;
    }
    st.enviada = true; st.dniEnviado = dni; st.miId = r.id; go(idx("final"));
  });

  document.addEventListener("keydown", e => { if (ruta() !== "cartilla" || e.target.matches("input")) return; if (e.key === "ArrowRight" && S[st.i].id !== "registro" && st.i < S.length - 1) avanzar(); if (e.key === "ArrowLeft") go(st.i - 1); });
  let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => document.querySelectorAll("[data-trama]").forEach(trama), 150); });
  window.addEventListener("hashchange", () => render());

  /* banner del modo demo */
  if (D.modo === "demo") {
    const b = $("#demo"); b.hidden = false;
    b.innerHTML = `Versión de muestra: los datos quedan solo en este celular. <a href="#" id="reset">Empezar de nuevo</a>`;
    b.addEventListener("click", ev => { if (ev.target.id !== "reset") return; ev.preventDefault(); try { localStorage.removeItem(KEY); } catch (e) {} D.borrarDemo(); location.hash = "#/"; location.reload(); });
  }
  render();
})();
