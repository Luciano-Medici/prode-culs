/* =========================================================
   PRODE CULS · panel de administración
   ========================================================= */
(function () {
  const C = window.CONFIG;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const EQ = C.EQUIPOS;
  const root = $("#adm");

  if (!C.SUPABASE_URL) { root.innerHTML = `<div class="alert">Falta configurar Supabase en js/config.js.</div>`; return; }
  const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);

  const S = { email: "", tab: "resultados", res: null, modo: "dia", jornada: null, rows: null, sorteo: null, msg: {}, draft: {} };

  async function rpc(fn, args) { const { data, error } = await sb.rpc(fn, args || {}); if (error) throw error; return data; }
  const errTxt = e => (e && (e.message || e.error_description)) || "Error inesperado";
  const cuartoTxt = c => c === "0" ? "sin gol" : c ? c + "º" : "";
  const fecha = iso => new Date(iso).toLocaleString("es-AR", { timeZone: "America/Argentina/Cordoba", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });

  /* ---------- acceso ---------- */
  function vLogin(msg) {
    root.innerHTML = `<form class="login" id="login">
      <span class="logo" role="img" aria-label="CULS" style="width:120px;color:var(--negro)"></span>
      <h2 class="h" style="margin:4px 0 6px">Panel del prode</h2>
      <div class="field"><label for="l-mail">Mail</label><input id="l-mail" type="email" autocomplete="username" required></div>
      <div class="field"><label for="l-pass">Contraseña</label><input id="l-pass" type="password" autocomplete="current-password" required></div>
      <button class="cta dark" type="submit">Entrar <span>→</span></button>
      <div class="msg e" id="l-msg">${esc(msg || "")}</div></form>`;
  }

  async function arrancar() {
    const { data } = await sb.auth.getSession();
    if (!data.session) return vLogin();
    S.email = data.session.user.email;
    let ok = false; try { ok = await rpc("es_admin"); } catch (e) {}
    if (!ok) { await sb.auth.signOut(); return vLogin(`${S.email} no está habilitado como administrador.`); }
    await cargar(); render();
  }

  async function cargar() { S.res = await rpc("admin_resumen"); }

  /* ---------- pantallas ---------- */
  function shell(body) {
    const tabs = [["resultados", "Resultados"], ["tablas", "Tablas y sorteo"], ["preguntas", "Preguntas"], ["datos", "Participantes"]];
    return `<div class="top"><div class="t"><span class="logo" role="img" aria-label="CULS"></span>Panel del prode</div>
      <div class="who"><span>${esc(S.email)}</span><button class="btn ghost" type="button" data-salir>Salir</button></div></div>
      <div class="atabs" role="group">${tabs.map(([k, n]) => `<button type="button" data-tab="${k}" aria-pressed="${S.tab === k}">${n}</button>`).join("")}</div>${body}`;
  }

  function vResultados() {
    const byId = Object.fromEntries(S.res.partidos.map(p => [p.id, p]));
    const faltan = C.JORNADAS.flatMap(j => j.partidos).filter(p => !byId[p.id]);
    const aviso = faltan.length ? `<div class="alert">El fixture de la web no coincide con el de la base (faltan: ${faltan.map(p => p.id).join(", ")}). Volvé a correr el archivo SQL actualizado.</div>` : "";
    return `${aviso}<p class="muted">Cargá el resultado de cada partido a los 60 minutos (sin shoot-out) y el cuarto del primer gol. Las tablas de una jornada se calculan cuando están cargados sus dos partidos.</p>` +
      C.JORNADAS.map(j => {
        return `<div class="card"><div class="jh"><b>Jornada ${j.n} <span class="muted">${j.fecha}</span></b></div>` +
          j.partidos.map(m => {
            const p0 = byId[m.id] || {}; const has = p0.l != null; const ms = S.msg[m.id];
            const p = (ms && ms.e && S.draft[m.id]) || p0;
            return `<div class="pr" data-id="${m.id}">
              <div class="eq">${m.cat} <small>${m.hora} h, ${Date.now() >= Date.parse(m.inicio) ? "pronósticos cerrados" : "pronósticos abiertos"}</small></div>
              <div class="gl"><span>${m.local}</span><input type="number" min="0" max="30" inputmode="numeric" data-f="l" value="${p.l != null ? p.l : ""}" aria-label="Goles ${EQ[m.local]}"><span>–</span><input type="number" min="0" max="30" inputmode="numeric" data-f="v" value="${p.v != null ? p.v : ""}" aria-label="Goles ${EQ[m.visita]}"><span>${m.visita}</span></div>
              <select data-f="c" aria-label="Cuarto del primer gol"><option value="">Primer gol</option>${["1", "2", "3", "4", "0"].map(c => `<option value="${c}" ${p.c === c ? "selected" : ""}>${c === "0" ? "Sin gol" : c + "º cuarto"}</option>`).join("")}</select>
              <button class="btn v" type="button" data-guardar="${m.id}">Guardar</button>
              <button class="btn ghost" type="button" data-borrar="${m.id}" ${has ? "" : "disabled"}>Borrar</button>
              <div class="msg ${ms && ms.e ? "e" : ""}" style="grid-column:1/-1">${ms ? esc(ms.t) : has ? `<span class="st ok">Cargado: ${p0.l}–${p0.v}, primer gol ${cuartoTxt(p0.c)}</span>` : `<span class="st pend">Sin resultado</span>`}</div>
            </div>`;
          }).join("") + `</div>`;
      }).join("");
  }

  function jornadasCompletas() {
    const byId = Object.fromEntries(S.res.partidos.map(p => [p.id, p]));
    return C.JORNADAS.filter(j => j.partidos.every(m => byId[m.id] && byId[m.id].l != null)).map(j => j.n);
  }

  // Bases, punto 8: entran al sorteo quienes hicieron SORTEO_MIN_PUNTOS o más en la jornada;
  // si nadie llega, quienes hicieron el puntaje más alto. Numerados por orden de envío.
  function candidatosDia() {
    const rows = S.rows || []; if (!rows.length) return { lista: [], minimo: true, max: 0 };
    const max = Math.max(...rows.map(r => r.pts));
    const minimo = max >= C.SORTEO_MIN_PUNTOS;
    const lista = rows.filter(r => minimo ? r.pts >= C.SORTEO_MIN_PUNTOS : r.pts === max)
      .slice().sort((a, b) => Date.parse(a.creado_en) - Date.parse(b.creado_en))
      .map((r, i) => ({ ...r, num: i + 1 }));
    return { lista, minimo, max };
  }
  const RECORDATORIO = `Antes de anunciarlo, confirmá que juega al hockey, que tiene 12 años o más y, si es menor de 18, pedile la autorización firmada del Anexo de las bases. Tiene 72 horas para responder.`;

  function vTablas() {
    const comp = jornadasCompletas();
    if (S.jornada == null) S.jornada = comp[comp.length - 1] || 1;
    const dia = S.modo === "dia";
    const rows = S.rows || [];
    const incompleta = dia && !comp.includes(S.jornada);
    const cd = dia ? candidatosDia() : null;
    const enSorteo = new Set(cd ? cd.lista.map(r => r.dni) : []);
    const marcado = r => dia ? enSorteo.has(r.dni) : r.pos <= C.TOP_SPONSOREO;
    const tabla = rows.length ? `<div class="scroll"><table><thead><tr><th>#</th><th>Nombre</th><th>Documento</th><th>Mail</th><th>Instagram</th><th>Club</th><th>Pts</th><th>Exactos</th><th>Dif. goles</th><th>Origen</th><th>Enviada</th></tr></thead><tbody>
      ${rows.map(r => `<tr class="${marcado(r) ? "tt" : ""}"><td>${r.pos}</td><td>${esc(r.nombre)} ${esc(r.apellido)}</td><td>${esc(r.dni)}</td><td>${esc(r.mail)}</td><td>@${esc(r.ig)}</td><td>${esc(r.club || "")}</td><td class="n">${r.pts}</td><td>${r.exactos}</td><td>${r.dif}</td><td>${esc(r.origen || "")}</td><td>${fecha(r.creado_en)}</td></tr>`).join("")}
      </tbody></table></div>` : `<p class="muted">Todavía no hay participantes en esta tabla.</p>`;

    let premio = "";
    if (dia && rows.length && !incompleta) {
      const L = cd.lista, w = S.sorteo && S.sorteo.jornada === S.jornada ? S.sorteo : null;
      const excl = (w && w.excluidos) || [];
      premio = `<div class="card"><div class="jh"><b>Sorteo del día, jornada ${S.jornada}</b><span class="st ok">${L.length} ${L.length === 1 ? "participante" : "participantes"}</span></div>
        <p class="muted">${cd.minimo ? `Entran quienes hicieron ${C.SORTEO_MIN_PUNTOS} puntos o más en la jornada.` : `Nadie llegó a ${C.SORTEO_MIN_PUNTOS} puntos: entran quienes hicieron el puntaje más alto (${cd.max}).`} Están numerados por orden de envío del formulario. Publicá la lista en @${C.INSTAGRAM} antes de sortear y grabá o transmití el sorteo.</p>
        <div class="bar">
          <button class="btn ghost" type="button" data-img-lista>Descargar lista para historia</button>
          <button class="btn ghost" type="button" data-csv-lista>Descargar lista (CSV)</button>
          ${L.length === 1 ? "" : `<button class="btn v" type="button" data-sortear>${w ? "Volver a sortear sin el ganador anterior" : "Sortear número ganador"}</button>`}
        </div>
        ${L.length === 1 ? `<div class="winner"><span class="st">Una sola persona en condiciones: gana directamente</span><b>${esc(L[0].nombre)} ${esc(L[0].apellido)}</b>@${esc(L[0].ig)}, documento ${esc(L[0].dni)}, ${esc(L[0].mail)}<br><span style="font-size:13px">${RECORDATORIO}</span></div>` : ""}
        ${w ? `<div class="winner"><span class="st">Número sorteado: ${w.r.num} de ${L.length}${excl.length ? ` (sin los números ${excl.join(", ")})` : ""}</span><b>${esc(w.r.nombre)} ${esc(w.r.apellido)}</b>@${esc(w.r.ig)}, documento ${esc(w.r.dni)}, ${esc(w.r.mail)}<br><span style="font-size:13px">Sorteado el ${fecha(w.t)}. ${RECORDATORIO} Si no cumple o no responde, tocá "Volver a sortear".</span></div>` : ""}
        <div class="scroll" style="margin-top:10px"><table><thead><tr><th>N°</th><th>Instagram</th><th>Nombre</th><th>Pts</th></tr></thead><tbody>
        ${L.map(r => `<tr class="${w && w.r.num === r.num ? "tt" : ""}" style="${excl.includes(r.num) ? "opacity:.4;text-decoration:line-through" : ""}"><td>${r.num}</td><td>@${esc(r.ig)}</td><td>${esc(r.nombre)} ${esc(r.apellido)}</td><td class="n">${r.pts}</td></tr>`).join("")}
        </tbody></table></div></div>`;
    }
    if (!dia && rows.length) {
      const g = rows[0];
      premio = `<div class="winner"><span class="st">Primero de la tabla general: gana el año de sponsoreo</span><b>${esc(g.nombre)} ${esc(g.apellido)}</b>@${esc(g.ig)}, documento ${esc(g.dni)}, ${esc(g.mail)}, ${g.pts} puntos<br><span style="font-size:13px">${RECORDATORIO} Si no cumple, el premio pasa a quien sigue en la tabla.</span></div>`;
    }
    return `<div class="bar">
        <button class="btn ${dia ? "" : "ghost"}" type="button" data-modo="dia">Del día</button>
        <button class="btn ${dia ? "ghost" : ""}" type="button" data-modo="general">General</button>
        ${dia ? `<select id="selJ" aria-label="Jornada">${C.JORNADAS.map(j => `<option value="${j.n}" ${S.jornada === j.n ? "selected" : ""}>Jornada ${j.n} (${j.fecha})</option>`).join("")}</select>` : ""}
        <button class="btn ghost" type="button" data-csv-tabla>Descargar tabla (CSV)</button>
        <button class="btn ghost" type="button" data-img-tabla ${rows.length ? "" : "disabled"}>Descargar imagen (top 10)</button>
      </div>
      ${incompleta ? `<div class="alert">Esta jornada todavía no tiene cargados todos sus resultados: los puntos aparecen en 0.</div>` : ""}
      <p class="muted">Desempate: más resultados exactos, menor diferencia de goles y, por último, quien envió antes. Las preguntas no desempatan.</p>
      ${premio}
      <h2 class="h">${dia ? "Tabla de la jornada" : "Tabla general"}</h2>
      ${tabla}`;
  }

  function vPreguntas() {
    return `<p class="muted">Las preguntas no suman puntos ni desempatan. Cargar la respuesta correcta es opcional y solo sirve como registro.</p>` +
      C.HISTORIAS.map(h => {
        const cur = S.res.preguntas[h.n]; const ms = S.msg["q" + h.n];
        return `<div class="card"><div class="jh"><b>${esc(h.pregunta)}</b><span class="st ${cur ? "ok" : "pend"}">${cur ? "Definida" : "Sin definir"}</span></div>
          <div class="bar"><select data-q="${h.n}"><option value="">Sin definir</option>${h.opciones.map(o => `<option ${cur === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>
          <button class="btn v" type="button" data-guardarq="${h.n}">Guardar</button><span class="msg ${ms && ms.e ? "e" : ""}">${ms ? esc(ms.t) : ""}</span></div></div>`;
      }).join("");
  }

  function vDatos() {
    const r = S.res;
    const kp = (n, t) => `<div><b>${n}</b>${t}</div>`;
    return `<div class="kpis">${kp(r.participantes, "Participantes")}${Object.entries(r.por_origen).map(([o, n]) => kp(n, "Origen: " + esc(o))).join("")}</div>
      <h2 class="h">Por día de envío</h2><div class="kpis">${Object.entries(r.por_dia).map(([d, n]) => kp(n, d)).join("") || `<p class="muted">Sin datos.</p>`}</div>
      <h2 class="h">Exportar</h2>
      <p class="muted">Una fila por participante con sus datos, puntos, cada pronóstico y cada respuesta. Se abre en Excel o Google Sheets. Conviene bajarlo todas las noches como copia de seguridad.</p>
      <div class="bar"><button class="btn" type="button" data-exportar>Descargar todo (CSV)</button></div>
      <h2 class="h">Email marketing</h2>
      <p class="muted">Solo las personas que tildaron "Acepto recibir promociones". Columnas listas para importar en Mailchimp, Brevo o similar: Email, Nombre, Apellido, Instagram, Club, Origen y Fecha de alta. Quien no aceptó promociones no aparece en este archivo.</p>
      <div class="bar"><button class="btn v" type="button" data-mailing>Descargar contactos para email marketing (CSV)</button><span class="msg" id="mMsg"></span></div>
      <h2 class="h">Borrar datos de prueba</h2>
      <p class="muted">Borra todos los prodes enviados y todos los resultados cargados. Usalo solo antes de lanzar, después de las pruebas. No se puede deshacer.</p>
      <div class="bar"><input class="inp" id="confBorrar" placeholder="Escribí BORRAR" autocomplete="off"><button class="btn r" type="button" data-borrartodo>Borrar todo</button><span class="msg" id="bMsg"></span></div>`;
  }

  async function render() {
    let body = "";
    if (S.tab === "resultados") body = vResultados();
    else if (S.tab === "tablas") { if (!S.rows) await cargarTabla(); body = vTablas(); }
    else if (S.tab === "preguntas") body = vPreguntas();
    else body = vDatos();
    root.innerHTML = shell(body);
  }

  async function cargarTabla() {
    if (S.modo === "dia" && S.jornada == null) { const c = jornadasCompletas(); S.jornada = c[c.length - 1] || 1; }
    S.rows = await rpc("admin_ranking", { p_jornada: S.modo === "dia" ? S.jornada : null });
  }

  /* ---------- CSV ---------- */
  // ";" abre bien en Excel en español; "," es el estándar que piden Mailchimp y Brevo
  function csv(nombre, filas, sep) {
    const q = v => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
    const txt = "﻿" + filas.map(f => f.map(q).join(sep || ";")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "text/csv;charset=utf-8" }));
    a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  }
  const hoy = () => new Date().toISOString().slice(0, 10);


  /* ---------- tabla como imagen para historias (1080 x 1920) ---------- */
  function cargarImg(src) { return new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; }); }
  function teñir(img, color, w) {
    const h = Math.round(w * img.naturalHeight / img.naturalWidth);
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d");
    x.drawImage(img, 0, 0, w, h); x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, w, h);
    return c;
  }
  async function imagenTabla() {
    const COL = { negro: "#2A2B28", blanco: "#DFE0DE", gris: "#899C99", naranja: "#BF4C36", verde: "#8CA14D" };
    try { await Promise.all(["700 90px Archivo", "600 34px 'Hanken Grotesk'"].map(f => document.fonts.load(f))); } catch (e) {}
    const W = 1080, H = 1920, M = 84;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d");
    x.fillStyle = COL.negro; x.fillRect(0, 0, W, H);
    const dia = S.modo === "dia", j = C.JORNADAS.find(z => z.n === S.jornada);

    // foto arriba, fundida con el fondo
    try {
      const foto = await cargarImg(`img/${dia ? j.img : "cover"}.jpg`);
      const fh = 760, r = Math.max(W / foto.naturalWidth, fh / foto.naturalHeight);
      x.drawImage(foto, (W - foto.naturalWidth * r) / 2, (fh - foto.naturalHeight * r) / 2, foto.naturalWidth * r, foto.naturalHeight * r);
      const g = x.createLinearGradient(0, 260, 0, fh); g.addColorStop(0, "rgba(42,43,40,0)"); g.addColorStop(1, COL.negro);
      x.fillStyle = g; x.fillRect(0, 0, W, fh);
    } catch (e) {}

    // logo
    try { const logo = await cargarImg("img/logo.png"); x.drawImage(teñir(logo, COL.blanco, 250), M, 86); } catch (e) {}
    x.font = "600 26px 'Hanken Grotesk', Arial"; x.fillStyle = COL.blanco; x.textBaseline = "alphabetic";
    if ("letterSpacing" in x) x.letterSpacing = "6px";
    x.textAlign = "right"; x.fillText("PRODE", W - M, 128); x.textAlign = "left";
    if ("letterSpacing" in x) x.letterSpacing = "0px";

    // título en cajas al ras de las letras
    const cajas = (lineas, y0, size, fondo, tinta, sangrias) => {
      x.font = `700 ${size}px Archivo, 'Arial Narrow', Arial`; if ("letterSpacing" in x) x.letterSpacing = `${-size * 0.045}px`;
      let y = y0;
      lineas.forEach((l, i) => {
        const w = x.measureText(l).width, px = M + (sangrias[i] || 0);
        x.fillStyle = fondo; x.fillRect(px - size * 0.03, y - size * 0.80, w + size * 0.09, size * 0.98);
        x.fillStyle = tinta; x.fillText(l, px, y);
        y += size * 1.02;
      });
      if ("letterSpacing" in x) x.letterSpacing = "0px";
      return y;
    };
    let y = cajas(dia ? ["Los mejores", "de la jornada"] : ["Tabla", "general"], 520, 112, COL.gris, COL.blanco, [0, 34]);
    cajas([dia ? `${String(j.n).padStart(2, "0")}/` : "del prode/"], y + 4, 112, COL.naranja, COL.negro, [12]);

    x.font = "600 26px 'Hanken Grotesk', Arial"; x.fillStyle = COL.gris; if ("letterSpacing" in x) x.letterSpacing = "4px";
    x.fillText(((dia ? `${j.fecha}  ` : "") + `${C.EVENTO} ${C.SEDE}`).toUpperCase(), M, 850);
    if ("letterSpacing" in x) x.letterSpacing = "0px";

    // top 10
    const top = (S.rows || []).slice(0, 10);
    const pub = r => (r.nombre || "").trim().split(/\s+/)[0] + " " + (r.apellido || "").trim().charAt(0).toUpperCase() + ".";
    let ry = 960;
    top.forEach(r => {
      x.font = "700 44px Archivo, Arial"; x.fillStyle = r.pos <= 3 ? COL.naranja : COL.gris; x.textAlign = "left";
      x.fillText(String(r.pos).padStart(2, "0"), M, ry);
      x.font = "600 46px 'Hanken Grotesk', Arial"; x.fillStyle = COL.blanco;
      x.fillText(pub(r), M + 110, ry);
      x.font = "700 60px Archivo, Arial"; x.textAlign = "right"; x.fillStyle = COL.blanco;
      x.fillText(String(r.pts), W - M, ry + 4); const wp = x.measureText(String(r.pts)).width;
      x.font = "600 20px 'Hanken Grotesk', Arial"; x.fillStyle = COL.gris; x.fillText("PTS", W - M - wp - 14, ry);
      x.textAlign = "left"; ry += 86;
    });

    // pie
    x.font = "600 30px 'Hanken Grotesk', Arial"; x.fillStyle = COL.blanco;
    x.fillText(dia ? `Entran al sorteo del día quienes hicieron ${C.SORTEO_MIN_PUNTOS} puntos o más.` : "El primero gana el año deportivo 2027 sponsoreado.", M, 1800);
    x.fillStyle = COL.verde; x.fillText("@" + C.INSTAGRAM, M, 1846);

    const a = document.createElement("a"); a.href = cv.toDataURL("image/png");
    a.download = `prode-culs-${dia ? "jornada-" + j.n : "general"}-${hoy()}.png`; document.body.appendChild(a); a.click(); a.remove();
  }


  /* ---------- lista numerada del sorteo como historia (1080 x 1920) ---------- */
  async function imagenLista() {
    const COL = { negro: "#2A2B28", blanco: "#DFE0DE", gris: "#899C99", naranja: "#BF4C36", verde: "#8CA14D" };
    try { await Promise.all(["700 90px Archivo", "600 34px 'Hanken Grotesk'"].map(f => document.fonts.load(f))); } catch (e) {}
    const L = candidatosDia().lista, j = C.JORNADAS.find(z => z.n === S.jornada);
    const W = 1080, H = 1920, M = 84;
    let logo = null; try { logo = teñir(await cargarImg("img/logo.png"), COL.blanco, 220); } catch (e) {}
    // hasta 13 por imagen en una columna, 30 en dos, 60 en tres; si son más, salen varias imágenes
    const n = L.length, cols = n <= 13 ? 1 : n <= 30 ? 2 : 3, porCol = cols === 1 ? 13 : cols === 2 ? 15 : 20;
    const fs = cols === 1 ? 44 : cols === 2 ? 34 : 26, porImg = cols * porCol, partes = Math.max(1, Math.ceil(n / porImg));
    for (let k = 0; k < partes; k++) {
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d");
      x.fillStyle = COL.negro; x.fillRect(0, 0, W, H);
      if (logo) x.drawImage(logo, M, 90);
      x.font = "600 26px 'Hanken Grotesk', Arial"; x.fillStyle = COL.blanco; x.textAlign = "right";
      if ("letterSpacing" in x) x.letterSpacing = "6px"; x.fillText(partes > 1 ? `PARTE ${k + 1} DE ${partes}` : "PRODE", W - M, 128); if ("letterSpacing" in x) x.letterSpacing = "0px"; x.textAlign = "left";
      const caja = (txt, y, size, fondo, tinta, sx) => {
        x.font = `700 ${size}px Archivo, 'Arial Narrow', Arial`; if ("letterSpacing" in x) x.letterSpacing = `${-size * 0.045}px`;
        const w = x.measureText(txt).width; x.fillStyle = fondo; x.fillRect(M + sx - size * 0.03, y - size * 0.80, w + size * 0.09, size * 0.98);
        x.fillStyle = tinta; x.fillText(txt, M + sx, y); if ("letterSpacing" in x) x.letterSpacing = "0px";
      };
      caja("Entran al", 330, 104, COL.gris, COL.blanco, 0);
      caja("sorteo del día", 436, 104, COL.gris, COL.blanco, 30);
      caja(`jornada ${String(j.n).padStart(2, "0")}/`, 542, 104, COL.naranja, COL.negro, 10);
      x.font = "600 26px 'Hanken Grotesk', Arial"; x.fillStyle = COL.gris; if ("letterSpacing" in x) x.letterSpacing = "4px";
      x.fillText(`${j.fecha} ${C.EVENTO} ${C.SEDE}`.toUpperCase(), M, 650); if ("letterSpacing" in x) x.letterSpacing = "0px";
      const parte = L.slice(k * porImg, (k + 1) * porImg), filas = Math.ceil(parte.length / cols) || 1;
      const top = 760, paso = Math.min(fs * 1.9, (1740 - top) / porCol), ancho = (W - 2 * M) / cols;
      parte.forEach((r, i) => {
        const c = Math.floor(i / filas), f = i % filas, px = M + c * ancho, py = top + f * paso;
        x.font = `700 ${fs}px Archivo, Arial`; x.fillStyle = COL.naranja; x.fillText(String(r.num).padStart(2, "0"), px, py);
        x.font = `600 ${fs}px 'Hanken Grotesk', Arial`; x.fillStyle = COL.blanco;
        let u = "@" + r.ig; while (x.measureText(u).width > ancho - fs * 2.4 && u.length > 4) u = u.slice(0, -2) + "…";
        x.fillText(u, px + fs * 1.9, py);
      });
      x.font = "600 30px 'Hanken Grotesk', Arial"; x.fillStyle = COL.blanco;
      x.fillText(`${n} ${n === 1 ? "participante" : "participantes"}, numerados por orden de envío del prode.`, M, 1800);
      x.fillStyle = COL.verde; x.fillText("@" + C.INSTAGRAM, M, 1846);
      const a = document.createElement("a"); a.href = cv.toDataURL("image/png");
      a.download = `prode-culs-sorteo-jornada-${j.n}${partes > 1 ? "-parte-" + (k + 1) : ""}-${hoy()}.png`; document.body.appendChild(a); a.click(); a.remove();
      await new Promise(r => setTimeout(r, 400));
    }
  }

  /* ---------- eventos ---------- */
  document.addEventListener("submit", async e => {
    if (e.target.id !== "login") return; e.preventDefault();
    const m = $("#l-msg"); m.textContent = "Entrando…";
    const { error } = await sb.auth.signInWithPassword({ email: $("#l-mail").value.trim(), password: $("#l-pass").value });
    if (error) { m.textContent = "Mail o contraseña incorrectos."; return; }
    arrancar();
  });

  document.addEventListener("change", async e => {
    if (e.target.id === "selJ") { S.jornada = +e.target.value; S.sorteo = null; S.rows = null; await render(); }
  });

  document.addEventListener("click", async e => {
    const t = e.target.closest("button"); if (!t) return;
    try {
      if (t.hasAttribute("data-salir")) { await sb.auth.signOut(); vLogin(); return; }
      if (t.dataset.tab) { S.tab = t.dataset.tab; S.msg = {}; if (t.dataset.tab === "tablas") S.rows = null; await cargar(); await render(); return; }
      if (t.dataset.modo) { S.modo = t.dataset.modo; S.rows = null; S.sorteo = null; await render(); return; }

      if (t.dataset.guardar || t.dataset.borrar) {
        const id = t.dataset.guardar || t.dataset.borrar; const row = t.closest(".pr");
        let args = { p_id: id, p_l: null, p_v: null, p_c: null };
        if (t.dataset.guardar) {
          const l = row.querySelector('[data-f="l"]').value, v = row.querySelector('[data-f="v"]').value, c = row.querySelector('[data-f="c"]').value;
          if (l === "" || v === "" || !c) { S.msg[id] = { e: 1, t: "Completá los goles de los dos equipos y el cuarto del primer gol." }; await render(); return; }
          args = { p_id: id, p_l: +l, p_v: +v, p_c: c }; S.draft[id] = { l: +l, v: +v, c };
        } else if (!confirm("¿Borrar el resultado de este partido?")) return;
        t.disabled = true;
        await rpc("admin_resultado", args);
        S.msg[id] = { t: t.dataset.guardar ? `Guardado: ${args.p_l}–${args.p_v}, primer gol ${cuartoTxt(args.p_c)}. Las tablas ya se actualizaron.` : "Resultado borrado." };
        await cargar(); await render(); return;
      }

      if (t.dataset.guardarq) {
        const n = +t.dataset.guardarq; const val = root.querySelector(`[data-q="${n}"]`).value;
        await rpc("admin_correcta", { p_n: n, p_correcta: val || null });
        S.msg["q" + n] = { t: "Guardado." }; await cargar(); await render(); return;
      }

      if (t.hasAttribute("data-sortear")) {
        const L = candidatosDia().lista;
        const prev = S.sorteo && S.sorteo.jornada === S.jornada ? S.sorteo : null;
        const excl = prev ? [...(prev.excluidos || []), prev.r.num] : [];
        if (prev && !confirm(`¿Volver a sortear sin el número ${prev.r.num}? Usalo solo si el ganador no cumple las bases o no respondió.`)) return;
        const pool = L.filter(r => !excl.includes(r.num));
        if (!pool.length) { alert("No quedan participantes en la lista para volver a sortear."); return; }
        const rnd = new Uint32Array(1); crypto.getRandomValues(rnd);
        S.sorteo = { jornada: S.jornada, r: pool[rnd[0] % pool.length], excluidos: excl, t: new Date().toISOString() };
        await render(); return;
      }

      if (t.hasAttribute("data-csv-lista")) {
        const L = candidatosDia().lista;
        csv(`prode-culs-sorteo-jornada-${S.jornada}-${hoy()}.csv`, [["Número", "Instagram", "Nombre", "Apellido", "Documento", "Mail", "Puntos", "Enviada"],
          ...L.map(r => [r.num, "@" + r.ig, r.nombre, r.apellido, r.dni, r.mail, r.pts, fecha(r.creado_en)])]);
        return;
      }

      if (t.hasAttribute("data-img-lista")) { await imagenLista(); return; }

      if (t.hasAttribute("data-csv-tabla")) {
        const rows = S.rows || [];
        csv(`prode-culs-${S.modo === "dia" ? "jornada-" + S.jornada : "general"}-${hoy()}.csv`,
          [["Puesto", "Puntos", "Exactos", "Dif. goles", "Nombre", "Apellido", "Documento", "Mail", "Instagram", "Club", "Sigue", "Acepta promociones", "Origen", "Enviada"],
          ...rows.map(r => [r.pos, r.pts, r.exactos, r.dif, r.nombre, r.apellido, r.dni, r.mail, "@" + r.ig, r.club, r.sigo ? "sí" : "no", r.promos ? "sí" : "no", r.origen, fecha(r.creado_en)])]);
        return;
      }

      if (t.hasAttribute("data-exportar")) {
        t.disabled = true; const data = await rpc("admin_exportar"); t.disabled = false;
        const ps = C.JORNADAS.flatMap(j => j.partidos.map(m => ({ ...m, j: j.n })));
        csv(`prode-culs-participantes-${hoy()}.csv`,
          [["Puesto", "Puntos", "Exactos", "Dif. goles", "Nombre", "Apellido", "Documento", "Mail", "Instagram", "Club", "Sigue", "Acepta promociones", "Origen", "Enviada",
            ...ps.map(m => `J${m.j} ${m.local}-${m.visita}`), ...C.HISTORIAS.map(h => "Pregunta " + h.n)],
          ...data.map(r => [r.pos, r.pts, r.exactos, r.dif, r.nombre, r.apellido, r.dni, r.mail, "@" + r.ig, r.club, r.sigo ? "sí" : "no", r.promos ? "sí" : "no", r.origen, fecha(r.creado_en),
            ...ps.map(m => { const p = r.pronos[m.id]; return p ? `${p.l}-${p.v} (${cuartoTxt(p.c)})` : ""; }),
            ...C.HISTORIAS.map(h => r.resp["h" + h.n] || "")])]);
        return;
      }

      if (t.hasAttribute("data-mailing")) {
        t.disabled = true; const data = await rpc("admin_exportar"); t.disabled = false;
        const ok = data.filter(r => r.promos);
        csv(`prode-culs-email-marketing-${hoy()}.csv`,
          [["Email", "Nombre", "Apellido", "Instagram", "Club", "Origen", "Fecha de alta"],
          ...ok.map(r => [r.mail, r.nombre, r.apellido, "@" + r.ig, r.club, r.origen, new Date(r.creado_en).toLocaleDateString("es-AR", { timeZone: "America/Argentina/Cordoba" })])], ",");
        $("#mMsg").textContent = `${ok.length} contactos de ${data.length} participantes.`;
        return;
      }

      if (t.hasAttribute("data-img-tabla")) { await imagenTabla(); return; }

      if (t.hasAttribute("data-borrartodo")) {
        const v = $("#confBorrar").value.trim();
        if (v !== "BORRAR") { $("#bMsg").textContent = "Escribí BORRAR en mayúsculas para confirmar."; return; }
        if (!confirm("Se borran TODOS los prodes y TODOS los resultados. ¿Seguro?")) return;
        const r = await rpc("admin_borrar_todo", { p_confirmar: "BORRAR" });
        await cargar(); await render(); setTimeout(() => { const m = $("#bMsg"); if (m) m.textContent = `Listo: se borraron ${r.borrados} prodes.`; }, 0);
        return;
      }
    } catch (err) {
      const id = t.dataset.guardar || t.dataset.borrar;
      if (id) { S.msg[id] = { e: 1, t: errTxt(err) }; await render(); }
      else alert(errTxt(err));
    }
  });

  arrancar();
})();
