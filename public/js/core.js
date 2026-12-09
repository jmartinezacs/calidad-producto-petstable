// =====================================================================
// Núcleo compartido: cliente Supabase, estado de sesión y utilidades UI.
// =====================================================================
const cfg = window.BROM_CONFIG || {};
export const TZ = 'America/Mexico_City';
export const APP_VERSION = cfg.APP_VERSION || '1.0.0';
// Dentro del Portal Pet's Table (theme-init.js lo detecta) la app vive en /liberacion/ y comparte
// con el portal la sesión, «Mantener sesión» y el tema; sola, en /, conserva sus llaves de siempre.
export const BASE = window.APP_BASE || '/';
export const EN_PORTAL = !!window.APP_PORTAL;
export const K_REMEMBER = EN_PORTAL ? 'portal.remember' : 'brom.remember';
export const K_THEME = EN_PORTAL ? 'portal.theme' : 'brom.theme';

// ---------- Almacenamiento de sesión ("Mantener sesión") ----------
function safe(fn, fallback) { try { return fn(); } catch { return fallback; } }
export const prefs = {
  get: (k) => safe(() => localStorage.getItem(k), null),
  set: (k, v) => safe(() => localStorage.setItem(k, v)),
  del: (k) => safe(() => localStorage.removeItem(k)),
};
const memory = new Map();
function activeStore() {
  const remember = prefs.get(K_REMEMBER) !== '0';
  return safe(() => (remember ? window.localStorage : window.sessionStorage), null);
}
const authStorage = {
  getItem: (k) => safe(() => activeStore()?.getItem(k), null) ?? memory.get(k) ?? null,
  setItem: (k, v) => { if (safe(() => (activeStore()?.setItem(k, v), true), false) !== true) memory.set(k, v); },
  removeItem: (k) => { memory.delete(k); safe(() => localStorage.removeItem(k)); safe(() => sessionStorage.removeItem(k)); },
};

if (!window.supabase || !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) {
  throw new Error('Configuración de Supabase no disponible.');
}
export const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: authStorage, storageKey: EN_PORTAL ? 'portal-auth' : 'brom-auth' },
});

export const state = { session: null, profile: null, isAdmin: false };
// Funciones que un módulo publica para otro sin importarlo (evita dependencias circulares)
export const ganchos = {};

// ---------- Formato y fechas ----------
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function todayISO() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
export function nowHHMM() {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
}
export function addDays(iso, n) {
  const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
}
export function isoDow(iso) { const d = new Date(iso + 'T12:00:00Z').getUTCDay(); return d === 0 ? 7 : d; }
export function isWeekday(iso) { const d = isoDow(iso); return d >= 1 && d <= 5; }
export const fmtDate = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');
export const fmtTime = (t) => (t ? String(t).slice(0, 5) : '—');
export function fmtDateTime(ts) {
  if (!ts) return '—';
  return new Intl.DateTimeFormat('es-MX', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ts));
}
export function fmtLongDate(iso) {
  return new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso + 'T12:00:00Z'));
}
export function monthShort(iso) {
  return new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', month: 'long' }).format(new Date(iso + 'T12:00:00Z'));
}
export const fmtNum = (n) => new Intl.NumberFormat('es-MX').format(Number(n || 0));

export function initials(name) {
  return String(name || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}
export const pill = (text, cls = 'gray') => `<span class="pill ${cls}">${esc(text)}</span>`;
export const icon = (name, cls = '') => `<i data-lucide="${name}"${cls ? ` class="${cls}"` : ''}></i>`;
export function refreshIcons() { try { window.lucide?.createIcons(); } catch { /* sin íconos */ } }
// Ilustración a color propia (fuentes/ilustraciones.src → public/emoji), mismo estilo que Ruta de calidad.
// Decorativa: alt vacío y oculta a lectores de pantalla.
// ---------------- Imágenes realistas (estándar Pet's Table, fase 2) ----------------
// Las ilustraciones se pueden sustituir por imágenes realistas en public/iconos3d/<nombre>.webp
// (256 × 256, fondo transparente; ver el README de esa carpeta). Solo se usan los nombres listados en
// ICONOS_3D; los demás conservan su ilustración. Si una imagen no carga, vuelve sola a la ilustración.
export const ICONOS_3D = new Set([ // Paquete de imágenes realistas (v1, 43 imágenes)
  'activo', 'almacenamiento', 'aprobada', 'bromatologico', 'buscar_vacio', 'calendario', 'camara', 'celular', 'certificado', 'cohete', 
  'correo', 'en_captura', 'firma', 'fisicoquimicos', 'folio', 'gafete', 'huella', 'inactivo', 'liberado', 
  'libro', 'listo_liberar', 'llave', 'microbiologia', 'monitor', 'n_alerta', 'n_avisos', 'n_ayuda', 
  'n_bitacora', 'n_catalogos', 'n_lotes', 'n_panel', 'n_perfil', 'n_recetas', 'n_resultados', 'n_usuarios', 
  'no_conforme', 'paquete', 'personas', 'puesto', 'recepcion', 'receta', 'rechazada', 'reloj', 'revertido', 'sensorial', 
  'tableta',
]);
const ICO3D_VER = '23';
export function con3d(n) { return !!n && ICONOS_3D.has(n); }
document.addEventListener('error', (e) => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement) || !img.classList.contains('ico3d') || !img.dataset.respaldo) return;
  const r = img.dataset.respaldo; delete img.dataset.respaldo; img.classList.remove('ico3d'); img.src = r;
}, true);
export const emoji = (slug, cls = '') => (con3d(slug)
  ? `<img class="emoji ico3d ${cls}" src="iconos3d/${slug}.webp?v=${ICO3D_VER}" data-respaldo="emoji/${slug}.svg" alt="" aria-hidden="true" loading="lazy" decoding="async">`
  : `<img class="emoji ${cls}" src="emoji/${slug}.svg" alt="" aria-hidden="true" loading="lazy" decoding="async">`);
// Ilustración de cada área de análisis (las áreas nuevas usan la de Fisicoquímico)
const ILUS_AREA = { bromatologico: 'bromatologico', fisicoquimico: 'fisicoquimicos', microbiologico: 'microbiologia', sensorial: 'sensorial' };
export const ilusArea = (id) => ILUS_AREA[id] || 'fisicoquimicos';
// Ilustración de cada estado del lote
export const ILUS_ESTADO = { en_proceso: 'en_captura', listo: 'listo_liberar', liberado: 'liberado', no_conforme: 'no_conforme', revertido: 'revertido' };

// Indicador (.kx). tono: orange, green, red, blue, violet o teal. ilus: ilustración de public/emoji.
// texto: el valor es una palabra. barra: porcentaje 0 a 100. go: ruta al pulsar (#/lotes…).
export function kpiHTML({ tono = 'orange', ico = 'circle', ilus = '', label, valor, desc = '', go = '', texto = false, barra = null }) {
  const link = go ? ` data-go="${esc(go)}" role="link" tabindex="0"` : '';
  return `<div class="kx t-${tono}${texto ? ' texto' : ''}${go ? ' go' : ''}"${link}>
    <span class="kx-ico${ilus ? ' ilus-box' : ''}" aria-hidden="true">${ilus ? emoji(ilus, 'ilus') : icon(ico)}</span>
    <div class="kx-top"><small>${esc(label)}</small></div>
    <strong${texto ? '' : ' data-cifra'} title="${esc(valor)}">${esc(valor)}</strong>${desc ? `<span class="kx-desc">${esc(desc)}</span>` : ''}
    ${barra !== null ? `<span class="kx-barra" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, barra))}%"></i></span>` : ''}
    ${go ? `<span class="kx-go">Ver detalle ${icon('arrow-right')}</span>` : ''}</div>`;
}
// Las cifras de los indicadores cuentan desde 0 (1,832 · 95.5 % · 12). Fijas si el usuario reduce el movimiento.
export function animarCifras(raiz) {
  if (!raiz || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  raiz.querySelectorAll('[data-cifra]').forEach((el) => {
    const m = el.textContent.trim().match(/^([\d,]+)(\.\d+)?(\s?%)?$/);
    if (!m) return;
    const fin = Number(`${m[1].replace(/,/g, '')}${m[2] || ''}`), dec = m[2] ? m[2].length - 1 : 0, suf = m[3] || '';
    if (!fin) return;
    const fmt = new Intl.NumberFormat('es-MX', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    const t0 = performance.now(), dur = 900;
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - (1 - k) ** 3;
      el.textContent = `${fmt.format(fin * e)}${suf}`;
      if (k < 1 && el.isConnected) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  });
}
// Indicadores con destino: clic, Enter o espacio
document.addEventListener('click', (e) => { const k = e.target.closest?.('.kx[data-go]'); if (k) navigate(k.dataset.go); });
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.kx[data-go]')) { e.preventDefault(); navigate(e.target.dataset.go); }
});

export function sanitizeSearch(q) { return String(q || '').replace(/[%,()*\\"'`;:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60); }
export function debounce(fn, ms = 300) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

// ---------- Catálogos de negocio ----------
export const ROLES = { admin: 'Administrador', usuario: 'Usuario' };
export const roleLabel = (r) => ROLES[r] || r || '—';
// Dictamen: true cumple, false no cumple, null pendiente (lo calculan los triggers de la base)
export function dictamenPill(v) {
  if (v === true) return `<span class="pill ok">${icon('check')} Cumple</span>`;
  if (v === false) return `<span class="pill bad">${icon('x')} No cumple</span>`;
  return `<span class="pill warn">${icon('hourglass')} Pendiente</span>`;
}
export const TIPOS_RESULTADO = { numerico: 'Cuantitativo', positivo_negativo: 'Cualitativo', verificacion: 'Verificación', texto: 'Texto' };
export const tipoLabel = (t) => TIPOS_RESULTADO[t] || 'Cuantitativo';
export const PARAMETROS = { ninguno: 'Sin parámetro', minimo: 'Mínimo', maximo: 'Máximo', exacto: 'Valor exacto', rango: 'Rango' };
// Especificación por receta (brom_especificaciones_receta.tipo_limite) → parámetro del método
const LIMITE_A_PARAM = { min: 'minimo', max: 'maximo', exacto: 'exacto', rango: 'rango', na: 'ninguno' };
export const PARAM_A_LIMITE = { minimo: 'min', maximo: 'max', exacto: 'exacto', rango: 'rango', ninguno: 'na' };
// Criterio aplicable: la especificación de la receta tiene prioridad sobre la del método
// (misma regla que brom_evaluar_resultado)
export function criterio(metodo, spec) {
  const m = { ...(metodo || {}) };
  if (spec && spec.aplica !== false) {
    m.parametro_referencia = LIMITE_A_PARAM[spec.tipo_limite] || 'ninguno';
    m.valor_referencia = spec.valor_referencia ?? m.valor_referencia;
    m.valor_referencia_max = spec.valor_referencia_max ?? m.valor_referencia_max;
    m.valor_referencia_texto = spec.valor_referencia_texto ?? m.valor_referencia_texto;
    m.particular = true;
  }
  return m;
}
export const fmtValor = (v, max = 4) => (v === null || v === undefined || v === '' ? '—' : new Intl.NumberFormat('es-MX', { maximumFractionDigits: max }).format(Number(v)));
export function refLabel(m) {
  const p = String(m?.parametro_referencia || 'ninguno').toLowerCase();
  const u = m?.unidades ? ` ${m.unidades}` : '';
  if (m?.tipo_resultado === 'verificacion') return 'Debe cumplir el criterio de calidad';
  if (m?.tipo_resultado && m.tipo_resultado !== 'numerico') {
    return p === 'exacto' && m.valor_referencia_texto ? `Esperado: ${m.valor_referencia_texto}` : 'Sin criterio de cumplimiento';
  }
  if (p === 'minimo') return `Mínimo ${fmtValor(m.valor_referencia)}${u}`;
  if (p === 'maximo') return `Máximo ${fmtValor(m.valor_referencia)}${u}`;
  if (p === 'exacto') return `Exacto ${fmtValor(m.valor_referencia)}${u}`;
  if (p === 'rango') return `De ${fmtValor(m.valor_referencia)} a ${fmtValor(m.valor_referencia_max)}${u}`;
  return 'Sin criterio de cumplimiento';
}
export const resultadoTxt = (r, m) => (r?.resultado_texto ?? (r?.resultado !== null && r?.resultado !== undefined ? `${fmtValor(r.resultado)}${m?.unidades ? ` ${m.unidades}` : ''}` : '—'));
// Fecha del lote (YYYY-MM-DD) en hora de Ciudad de México a partir de fecha_analisis
export function fechaLote(ts) {
  if (!ts) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ts));
}
// Mes completo con año: «Julio de 2026» (nunca abreviado)
export function mesLargo(ym) {
  const s = new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(`${ym.slice(0, 7)}-15T12:00:00Z`));
  return s.charAt(0).toUpperCase() + s.slice(1);
}
// Número de lote a partir de la fecha: DDMMYY (27/09/2026 → 270926)
export const loteDesdeFecha = (iso) => (iso ? `${iso.slice(8, 10)}${iso.slice(5, 7)}${iso.slice(2, 4)}` : '');
export const UNIDADES = ['%', 'g', 'kg', 'mg', 'µg', 'ng', 'mg/kg', 'g/kg', 'g/100g', 'mg/100g', 'mL/100g', 'mg/L', 'g/L', 'µg/L', 'µg/mL', 'ng/mL',
  'mol', 'mmol', 'mol/L', 'mmol/L', 'meq/L', 'mL', 'L', 'µL', 'ppm', 'ppb', 'mg/m³', 'UFC/g', 'UFC/mL', 'UFC/cm²', 'pH', 'AW', '°Brix',
  '°C', '°F', 'kcal', 'kJ', 'kcal/100g', 'kJ/100g', 'mS/cm', 'µS/cm', 'NTU', 'Pa', 'kPa', 'bar', 'mmHg', 'rpm', 's', 'min', 'h', 'µm', 'mm', 'cm'];
export const ESPECIES = [{ v: 'Perro', ico: 'dog' }, { v: 'Gato', ico: 'cat' }];
export const especieIco = (e) => ESPECIES.find((x) => x.v === e)?.ico || 'paw-print';
// Imagen 3D del perro o del gato (otras especies: huella)
export const especieImg = (e, cls = "") => (e === "Perro" || e === "Gato" ? `<span class="especie-img ${e === "Perro" ? "perro" : "gato"} ${cls}" role="img" aria-label="${esc(e)}"></span>` : icon("paw-print"));
// Ícono de una opción de selector: dog/cat usan la imagen 3D
const icoOpcion = (ico) => (ico === "dog" ? especieImg("Perro", "sm") : ico === "cat" ? especieImg("Gato", "sm") : icon(ico));
export const especieHTML = (e, cls = "") => (e ? `<span class="especie">${especieImg(e, cls)}${esc(e)}</span>` : "—");
// Proteína base de la receta, con su ícono
export const PROTEINAS = { res: { label: 'Res', ico: 'beef' }, pollo: { label: 'Pollo', ico: 'drumstick' }, cerdo: { label: 'Cerdo', ico: 'ham' }, pescado: { label: 'Pescado', ico: 'fish' }, cordero: { label: 'Cordero', ico: 'beef' }, otra: { label: 'Otra', ico: 'utensils' } };
export const proteinaHTML = (p) => (PROTEINAS[p] ? `<span class="proteina p-${p}">${icon(PROTEINAS[p].ico)}${esc(PROTEINAS[p].label)}</span>` : '');
// Mes abreviado con año para gráficas y ejes: «Nov 2026» (abreviatura estándar de tres letras)
const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
export const mesCorto = (ym) => `${MESES_CORTOS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;

// Catálogos (áreas, recetas, métodos, especificaciones y puestos) en caché de sesión
let catP = null;
export function getCatalogos({ force = false } = {}) {
  if (!catP || force) {
    catP = Promise.all([
      sb.from('brom_areas_analisis').select('id, nombre, descripcion, color, orden, activa').order('orden'),
      sb.from('brom_recetas').select('id, codigo, nombre_receta, activa, especie, color, proteina').order('codigo'),
      sb.from('brom_catalogo_metodos').select('id, metodo, referencia_normativa, unidades, activo, tipo_resultado, parametro_referencia, valor_referencia, valor_referencia_max, valor_referencia_texto, area, orden, recetas_aplica').order('orden').order('metodo'),
      sb.from('brom_especificaciones_receta').select('id, receta_id, metodo_id, tipo_limite, valor_referencia, valor_referencia_max, valor_referencia_texto, aplica'),
      sb.from('brom_puestos').select('id, nombre, areas_captura, puede_liberar, firma_certificado, activo').order('nombre'),
    ]).then((rs) => {
      rs.forEach((r) => { if (r.error) throw r.error; });
      const [areas, recetas, metodos0, specs, puestos] = rs.map((r) => r.data || []);
      const ordenArea = new Map(areas.map((a) => [a.id, a.orden]));
      const metodos = [...metodos0].sort((a, b) => (ordenArea.get(a.area) ?? 99) - (ordenArea.get(b.area) ?? 99) || a.orden - b.orden || a.metodo.localeCompare(b.metodo, 'es'));
      const specMap = new Map(specs.map((s) => [`${s.receta_id}|${s.metodo_id}`, s]));
      const spec = (recetaId, metodoId) => specMap.get(`${recetaId}|${metodoId}`) || null;
      const area = (id) => areas.find((a) => a.id === id) || { id, nombre: 'Sin área', color: '#64748B', orden: 99 };
      // Puestos activos que capturan un área (los administradores siempre capturan)
      const puestosArea = (id) => puestos.filter((p) => p.activo && (p.areas_captura || []).includes(id));
      // ¿El método se evalúa en la receta? (lista del método y especificación «No aplica»)
      const aplica = (m, recetaId) => (!m.recetas_aplica || m.recetas_aplica.includes(recetaId)) && spec(recetaId, m.id)?.aplica !== false;
      // Métodos que se exigen para liberar un lote de la receta (misma regla que brom_metodos_requeridos)
      const requeridos = (recetaId) => metodos.filter((m) => m.activo && area(m.area).activa !== false && aplica(m, recetaId));
      return { areas, recetas, metodos, specs, puestos, spec, area, puestosArea, aplica, requeridos };
    }).catch((e) => { catP = null; throw e; });
  }
  return catP;
}
export function invalidarCatalogos() { catP = null; dirP = null; }
// Lo que cada quien captura depende de su puesto; el rol solo define qué administra
export const puedeCapturar = (area) => state.isAdmin || (state.profile?.areas_captura || []).includes(area?.id);
export const puedeLiberar = () => state.isAdmin || !!state.profile?.puede_liberar;
export const puedeElegirFirmas = () => state.isAdmin || state.profile?.firma_certificado === 'jefe_calidad';
export const recetaTxt = (r) => (r ? `${r.codigo} · ${r.nombre_receta}` : 'Receta no disponible');
export const FIRMAS = { jefe_calidad: 'Jefe de calidad', inspector: 'Inspector de calidad' };
// Casilla con el estilo del sistema (las casillas nativas se deforman dentro de .field)
export function opcionCheck(name, value, label, checked, extra = '') {
  return `<label class="opt-check"><input type="checkbox" name="${esc(name)}" value="${esc(value)}" ${checked ? 'checked' : ''}><span class="mc-box">${icon('check')}</span><span>${extra}${esc(label)}</span></label>`;
}

// Directorio de usuarios (nombre, puesto, área y foto) para mostrar quién registró o firmó
let dirP = null;
export function getDirectorio() {
  if (!dirP) {
    dirP = sb.rpc('brom_directorio').then(({ data, error }) => {
      if (error) throw error;
      const lista = (data || []).map((u) => ({ ...u, foto: fotoDe(u) }));
      const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
      const porNombre = new Map(lista.map((u) => [norm(u.nombre_completo), u]));
      return { lista, porId: (id) => lista.find((u) => u.id === id) || null, porNombre: (n) => porNombre.get(norm(n)) || null };
    }).catch(() => { dirP = null; return { lista: [], porId: () => null, porNombre: () => null }; });
  }
  return dirP;
}
// Persona con foto: <foto> Nombre (para tablas y tarjetas)
export function personaHTML(nombre, dir, cls = 'sm') {
  if (!nombre) return '—';
  const u = dir?.porNombre(nombre);
  return `<span class="persona">${avatarHTML(nombre, u?.foto, cls)}<span>${esc(nombre)}</span></span>`;
}

// Estado de liberación de un lote:
// liberado (con folio) · no_conforme (algún resultado no cumple) · listo (todos los análisis
// requeridos cumplen) · en_proceso (faltan análisis por capturar o evaluar)
export const ESTADOS_LOTE = {
  liberado: { label: 'Liberado', cls: 'ok', ico: 'badge-check', color: '#16A34A' },
  listo: { label: 'Listo para liberar', cls: 'info', ico: 'shield-check', color: '#1BC7C7' },
  en_proceso: { label: 'En proceso', cls: 'warn', ico: 'hourglass', color: '#F59E0B' },
  no_conforme: { label: 'No conforme', cls: 'bad', ico: 'triangle-alert', color: '#E0464E' },
};
export function estadoLote(lote, resultados, cat) {
  const req = cat.requeridos(lote.receta_id);
  const porMetodo = new Map((resultados || []).map((r) => [r.metodo_id, r]));
  const faltan = req.filter((m) => porMetodo.get(m.id)?.cumple == null);
  const fallan = (resultados || []).filter((r) => r.cumple === false);
  const porArea = cat.areas.filter((a) => a.activa !== false).map((a) => {
    const ms = req.filter((m) => m.area === a.id);
    const rs = ms.map((m) => porMetodo.get(m.id));
    return {
      area: a, total: ms.length,
      cumple: rs.filter((r) => r?.cumple === true).length,
      noCumple: (resultados || []).filter((r) => r.cumple === false && cat.metodos.find((m) => m.id === r.metodo_id)?.area === a.id).length,
      pendientes: rs.filter((r) => r?.cumple == null).length,
    };
  }).filter((x) => x.total > 0 || x.noCumple > 0);
  const estado = lote.liberado_en ? 'liberado' : fallan.length ? 'no_conforme' : faltan.length ? 'en_proceso' : 'listo';
  return { estado, faltan, fallan, porArea, requeridos: req.length, completos: req.length - faltan.length };
}
export const estadoPill = (e, extra = '') => { const x = ESTADOS_LOTE[e] || ESTADOS_LOTE.en_proceso; return `<span class="pill ${x.cls}">${icon(x.ico)} ${esc(x.label)}${extra}</span>`; };

// Todos los resultados con su lote (base de Panel y Resultados)
export async function getResultados() {
  return fetchAll(() => sb.from('brom_resultados_analisis')
    .select('id, muestra_id, metodo_id, resultado, resultado_texto, cumple, analista_texto, created_at, brom_muestras!inner(id, lote, fecha_analisis, receta_id, dictamen_global, liberado_en)')
    .order('created_at', { ascending: true }).order('id'));
}

// ---------- Errores ----------
const CONSTRAINT_MSG = {
  brom_recetas_codigo_key: 'Ya existe una receta con ese código.',
  brom_catalogo_metodos_metodo_key: 'Ya existe un método con ese nombre.',
  brom_recetas_nombre_especie_key: 'Ya existe una receta con ese nombre para la misma especie.',
  brom_areas_analisis_nombre_key: 'Ya existe un área con ese nombre.',
  brom_areas_analisis_pkey: 'Ya existe un área con esa clave.',
  brom_catalogo_metodos_rango_check: 'En un rango, el valor mínimo debe ser menor o igual al máximo.',
  brom_especificaciones_valores_check: 'Revisa los valores de la especificación: el rango requiere mínimo y máximo, y los demás límites un solo valor.',
  brom_especificaciones_receta_unique: 'Esa receta ya tiene una especificación para el método.',
  brom_resultados_muestra_metodo_unique: 'El lote ya tiene un resultado para ese método.',
  brom_resultados_analisis_metodo_id_fkey: 'El método tiene resultados registrados; desactívalo en lugar de eliminarlo.',
  brom_usuarios_rol_check: 'El rol debe ser Administrador o Usuario.',
  brom_usuarios_puesto_fkey: 'El puesto tiene personas asignadas; cámbialas de puesto antes de eliminarlo.',
  brom_puestos_nombre_key: 'Ya existe un puesto con ese nombre.',
};
export function errMsg(err) {
  if (!err) return 'Ocurrió un error inesperado.';
  const msg = err.message || String(err);
  for (const [k, v] of Object.entries(CONSTRAINT_MSG)) if (msg.includes(k) || err.details?.includes?.(k)) return v;
  if (err.code === '23505') return 'El registro ya existe (dato duplicado).';
  if (err.code === '23503') return 'No se puede eliminar porque tiene registros relacionados. Puede desactivarlo en su lugar.';
  if (err.code === '23514') return 'Algún dato no cumple las reglas de validación.';
  if (err.code === '42501') return msg.includes('permission denied') || msg.includes('row-level security') ? 'No tiene permiso para realizar esta acción.' : msg;
  if (err.code === 'P0001') return msg;
  if (/row-level security|permission denied|Unauthorized/i.test(msg)) return 'No tiene permiso para realizar esta acción.';
  if (/exceeded the maximum allowed size|Payload too large/i.test(msg)) return 'El archivo es demasiado grande.';
  if (err.code === 'PGRST301' || /JWT expired|invalid JWT/i.test(msg)) return 'Su sesión expiró. Vuelva a iniciar sesión.';
  if (/Failed to fetch|NetworkError|Load failed|network/i.test(msg)) return 'No hay conexión con el servidor. Verifique su red e intente de nuevo.';
  return msg;
}
// Lanza el error de una respuesta de Supabase
export function must(res) { if (res.error) throw res.error; return res; }

// ---------- Toasts ----------
export function toast(message, type = 'info', ms = 4200) {
  const root = document.getElementById('toasts');
  const el = document.createElement('div');
  const ic = { success: 'check-circle-2', error: 'alert-octagon', warning: 'alert-triangle', info: 'info' }[type] || 'info';
  el.className = `toast ${type}`;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.innerHTML = `${icon(ic)}<div class="t-body">${esc(message)}</div><button type="button" aria-label="Cerrar">${icon('x')}</button>`;
  el.querySelector('button').addEventListener('click', () => el.remove());
  root.appendChild(el); refreshIcons();
  setTimeout(() => el.remove(), type === 'error' ? Math.max(ms, 7000) : ms);
}

// ---------- Modales ----------
let modalDepth = 0;
export function openModal({ title, subtitle = '', body = '', submitText = 'Guardar', onSubmit = null, size = '', danger = false, onOpen = null, confirmDiscard = true }) {
  return new Promise((resolve) => {
    const root = document.getElementById('modal-root');
    const wrap = document.createElement('div');
    wrap.className = 'modal';
    wrap.innerHTML = `
      <form class="modal-box ${size}" role="dialog" aria-modal="true" aria-labelledby="mt-${modalDepth}" novalidate>
        <header class="modal-head">
          <div><h3 id="mt-${modalDepth}">${esc(title)}</h3>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div>
          <button type="button" class="icon-btn" data-close aria-label="Cerrar">${icon('x')}</button>
        </header>
        <div class="modal-body">${body}</div>
        <footer class="modal-foot">
          ${onSubmit
            ? `<div class="form-error" role="alert"></div>
               <button type="button" class="btn secondary" data-close>Cancelar</button>
               <button type="submit" class="btn ${danger ? 'danger' : 'primary'}" data-submit>${esc(submitText)}</button>`
            : `<button type="button" class="btn secondary" data-close>Cerrar</button>`}
        </footer>
      </form>`;
    modalDepth++;
    root.appendChild(wrap);
    document.body.classList.add('modal-open');
    const form = wrap.querySelector('form');
    const errBox = wrap.querySelector('.form-error');
    let dirty = false, busy = false, result;
    form.addEventListener('input', () => { dirty = true; });

    const finish = () => {
      csCerrar();
      wrap.remove(); modalDepth--;
      document.removeEventListener('keydown', onKey);
      if (!root.children.length) document.body.classList.remove('modal-open');
      resolve(result);
    };
    const close = async (force = false) => {
      if (busy) return;
      if (!force && dirty && onSubmit && confirmDiscard) {
        const ok = await confirmDialog({ title: '¿Descartar cambios?', message: 'Hay información capturada que no se ha guardado.', confirmText: 'Descartar', danger: true });
        if (!ok) return;
      }
      finish();
    };
    const onKey = (e) => { if (e.key === 'Escape' && root.lastElementChild === wrap) { e.preventDefault(); close(); } };
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });

    const ctx = {
      form, wrap,
      setError: (m) => { if (errBox) errBox.textContent = m || ''; },
      close: (value) => { result = value; finish(); },
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!onSubmit || busy) return;
      ctx.setError('');
      const btn = form.querySelector('[data-submit]');
      busy = true; btn.disabled = true;
      const label = btn.innerHTML; btn.innerHTML = `<span class="spinner sm"></span> Guardando…`;
      try {
        const r = await onSubmit(ctx);
        if (r !== false) { result = r === undefined ? true : r; busy = false; finish(); return; }
      } catch (err) {
        console.error(err);
        ctx.setError(errMsg(err));
      }
      busy = false; btn.disabled = false; btn.innerHTML = label; refreshIcons();
    });
    refreshIcons();
    onOpen?.(ctx);
    setTimeout(() => form.querySelector('input:not([type=hidden]):not([disabled]), select, textarea')?.focus({ preventScroll: true }), 30);
  });
}

// Confirmación (opcionalmente con texto obligatorio, p. ej. motivo de cancelación)
export function confirmDialog({ title, message = '', confirmText = 'Confirmar', danger = false, input = null }) {
  const body = `<p style="margin:0 0 6px">${esc(message)}</p>
    ${input ? `<div class="field"><label for="cd-input">${esc(input.label)} ${input.required ? '<span class="req">*</span>' : ''}</label>
      <textarea id="cd-input" name="value" maxlength="${input.maxlength || 300}" ${input.required ? 'required' : ''} placeholder="${esc(input.placeholder || '')}"></textarea></div>` : ''}`;
  return openModal({
    title, body, submitText: confirmText, danger, size: 'sm', confirmDiscard: false,
    onSubmit: ({ form }) => {
      if (input) {
        if (!checkForm(form)) return false;
        return { value: form.elements.value.value.trim() };
      }
      return true;
    },
  }).then((r) => r || false);
}

// ---------- Validación de formularios ----------
function validityMessage(el) {
  const v = el.validity;
  if (v.valueMissing) return 'Campo obligatorio.';
  if (v.typeMismatch) return el.type === 'email' ? 'Correo electrónico inválido.' : 'Formato inválido.';
  if (v.patternMismatch) return el.dataset.patternMsg || 'Formato inválido.';
  if (v.tooShort) return `Mínimo ${el.minLength} caracteres.`;
  if (v.tooLong) return `Máximo ${el.maxLength} caracteres.`;
  if (v.rangeUnderflow) return `El valor mínimo es ${el.min}.`;
  if (v.rangeOverflow) return `El valor máximo es ${el.max}.`;
  if (v.stepMismatch) return 'Use un número entero.';
  if (v.badInput) return 'Valor inválido.';
  return 'Valor inválido.';
}
export function fieldError(el, msg) {
  const field = el.closest('.field') || el.parentElement;
  field.classList.add('invalid');
  const s = document.createElement('small'); s.className = 'field-error'; s.textContent = msg;
  field.appendChild(s);
}
export function clearErrors(form) {
  form.querySelectorAll('.field-error').forEach((e) => e.remove());
  form.querySelectorAll('.invalid').forEach((e) => e.classList.remove('invalid'));
}
export function checkForm(form, custom = {}) {
  clearErrors(form);
  let first = null;
  for (const el of form.elements) {
    if (!el.name || el.disabled || el.type === 'button' || el.type === 'submit') continue;
    let msg = '';
    if (el.required && typeof el.value === 'string' && el.type !== 'radio' && !el.value.trim()) msg = 'Campo obligatorio.';
    else if (el.willValidate && !el.checkValidity()) msg = validityMessage(el);
    if (!msg && custom[el.name]) msg = custom[el.name](el.value, form) || '';
    if (msg && !el.closest('.field')?.classList.contains('invalid')) { fieldError(el, msg); first ??= el; }
  }
  if (first) (first._cs?.btn || first).focus();
  return !first;
}
export function formValues(form) {
  const o = {};
  for (const [k, v] of new FormData(form).entries()) o[k] = typeof v === 'string' ? v.trim() : v;
  return o;
}
export const nullIfEmpty = (v) => (v === '' || v === undefined ? null : v);

// Contadores de caracteres en textareas con data-counter
export function bindCounters(root) {
  root.querySelectorAll('textarea[maxlength][data-counter]').forEach((ta) => {
    const lab = root.querySelector(`label[for="${ta.id}"]`);
    if (!lab) return;
    const c = document.createElement('span'); c.className = 'counter'; lab.appendChild(c);
    const upd = () => { c.textContent = `${ta.value.length}/${ta.maxLength}`; };
    ta.addEventListener('input', upd); upd();
  });
}

// ---------- Estados vacíos ----------
// Ícono lucide → ilustración a color de 60 px (los que no estén en el mapa conservan el ícono)
const ILUS_VACIO = {
  'book-open': 'n_recetas', 'book-x': 'libro', briefcase: 'puesto', 'flask-conical': 'n_lotes', 'flask-round': 'fisicoquimicos', history: 'n_bitacora',
  inbox: 'paquete', layers: 'n_catalogos', 'line-chart': 'n_resultados', 'search-x': 'buscar_vacio', 'shield-check': 'activo', table: 'n_resultados', users: 'personas',
};
export function emptyState({ ico = 'inbox', title, text = '', action = '' }) {
  const il = ILUS_VACIO[ico];
  return `<div class="empty"><div class="empty-ico${il ? ' ilus' : ''}">${il ? emoji(il) : icon(ico)}</div><b>${esc(title)}</b>${text ? `<p>${esc(text)}</p>` : ''}${action}</div>`;
}
export function errorState(err, retryAction = 'retry') {
  return `<div class="empty error"><div class="empty-ico ilus">${emoji('n_alerta')}</div><b>No se pudo cargar la información</b><p>${esc(errMsg(err))}</p>
    <button class="btn secondary" data-action="${retryAction}">${icon('refresh-cw')} Reintentar</button></div>`;
}


// ---------- Gráficas ----------
const charts = new Set();
const chartConfigs = new WeakMap();
export function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
// Colores distintos para cada barra o segmento (no se repiten mientras alcancen)
export const PALETTE = ['#F58020', '#1BC7C7', '#7E22CE', '#16A34A', '#DB2777', '#2563EB', '#CA8A04', '#0891B2', '#DC2626', '#65A30D',
  '#C2410C', '#0D9488', '#E8890C', '#4F46E5', '#BE185D', '#475569'];
// Categorías sin color propio: paleta validada para daltonismo, en orden y nunca cíclica
// (de la novena en adelante, gris neutro). Las recetas, áreas y estados conservan su color de negocio.
const PALETA_CAT = { claro: ['#2A78D6', '#EB6834', '#1BAF7A', '#EDA100', '#E87BA4', '#008300', '#6250D6', '#E34948'], oscuro: ['#3987E5', '#D95926', '#199E70', '#C98500', '#D55181', '#008300', '#9085E9', '#E66767'] };
const temaOscuro = () => document.documentElement.dataset.theme === 'dark' || (document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
export const paletaCat = () => PALETA_CAT[temaOscuro() ? 'oscuro' : 'claro'];
export const colorN = (i) => paletaCat()[i] || '#94A3B8';
// Etiqueta de datos: el valor centrado dentro de cada barra o segmento de pastel
// (se dibuja en el canvas, así que también aparece al copiar la gráfica)
const etiquetasDatos = {
  id: 'bromEtiquetas',
  afterDatasetsDraw(chart) {
    const tipo = chart.config.type;
    if (!['bar', 'doughnut', 'pie'].includes(tipo)) return;
    const { ctx } = chart;
    const horiz = chart.options.indexAxis === 'y';
    ctx.save();
    ctx.font = `800 ${chart.canvas.dataset.zoom ? 15 : 11}px Inter, Segoe UI, system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    chart.data.datasets.forEach((ds, di) => {
      const meta = chart.getDatasetMeta(di);
      if (meta.hidden || meta.type === 'line') return;
      meta.data.forEach((el, i) => {
        const v = Number(ds.data[i]);
        if (!v || el.hidden) return;
        // _porcentaje: el segmento muestra su proporción del total (gráficas de pastel)
        const total = ds._porcentaje ? ds.data.reduce((s, n) => s + Number(n || 0), 0) : 0;
        const label = ds._porcentaje ? `${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 }).format((v / total) * 100)} %`
          : `${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 }).format(v)}${ds._sufijo || ''}`;
        let x, y, dentro = true;
        if (tipo === 'bar') {
          const p = el.getProps(['x', 'y', 'base'], true);
          const largo = horiz ? Math.abs(p.x - p.base) : Math.abs(p.base - p.y);
          const ancho = ctx.measureText(label).width + 6;
          dentro = largo >= (horiz ? ancho : 16);
          if (dentro) { x = horiz ? (p.x + p.base) / 2 : p.x; y = horiz ? p.y : (p.y + p.base) / 2; }
          else { x = horiz ? p.x + ancho / 2 + 8 : p.x; y = horiz ? p.y : p.y - 13; }
        } else {
          if (el.circumference < 0.12) return;
          // Dona con cifra al centro: el segmento dominante no repite la cifra
          if (ds._centro && el.circumference > Math.PI * 1.6) return;
          ({ x, y } = el.tooltipPosition(true));
        }
        if (dentro) {
          ctx.shadowColor = 'rgba(9, 13, 18, .45)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(label, x, y);
          ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        } else {
          // Fuera de la barra: píldora con el color de la tarjeta y borde del color de la barra
          const w = ctx.measureText(label).width + 12, h = chart.canvas.dataset.zoom ? 22 : 18;
          const col = Array.isArray(ds._color) ? ds._color[i] : (ds._color || cssVar('--muted'));
          ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
          ctx.fillStyle = cssVar('--card') || '#fff'; ctx.fill();
          ctx.lineWidth = 1.5; ctx.strokeStyle = typeof col === 'string' ? col : '#94A3B8'; ctx.stroke();
          ctx.fillStyle = cssVar('--text') || '#172431';
          ctx.fillText(label, x, y + .5);
        }
      });
    });
    ctx.restore();
  },
};
// Color hexadecimal → rgba (para degradados); otros formatos se devuelven igual
export function rgba(hex, a = 1) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
// Mezcla con blanco (0–1): tono claro del mismo color para el degradado de las barras
function aclarar(hex, k) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16), f = (c) => Math.round(c + (255 - c) * k);
  return `rgb(${f((n >> 16) & 255)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
}
const colorDe = (col, i) => (Array.isArray(col) ? col[i % col.length] : col);
// Barras: degradado del color pleno (extremo de la barra) a un tono más claro (base)
function degradadoBarra(c, col, horiz) {
  const base = colorDe(col, c.dataIndex);
  const area = c.chart.chartArea;
  if (!area || typeof base !== 'string' || !base.startsWith('#')) return base;
  const g = horiz ? c.chart.ctx.createLinearGradient(area.left, 0, area.right, 0) : c.chart.ctx.createLinearGradient(0, area.bottom, 0, area.top);
  g.addColorStop(0, aclarar(base, 0.4));
  g.addColorStop(1, base);
  return g;
}
// Líneas: área bajo la curva que se desvanece hacia abajo
function degradadoArea(c, col) {
  const area = c.chart.chartArea;
  if (!area || typeof col !== 'string') return rgba(col, 0.12);
  const g = c.chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
  g.addColorStop(0, rgba(col, 0.26));
  g.addColorStop(1, rgba(col, 0));
  return g;
}
// Dona: cifra principal al centro (dataset._centro = { valor, etiqueta, color })
const centroDona = {
  id: 'bromCentro',
  afterDatasetsDraw(chart) {
    const ds = chart.data.datasets[0];
    if (chart.config.type !== 'doughnut' || !ds?._centro) return;
    const arco = chart.getDatasetMeta(0).data.find((a) => a && !a.hidden);
    if (!arco) return;
    const { x, y, innerRadius } = arco.getProps(['x', 'y', 'innerRadius'], true);
    const zoom = !!chart.canvas.dataset.zoom;
    const t = Math.max(14, Math.min(innerRadius * 0.42, zoom ? 46 : 30));
    const { ctx } = chart;
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 ${t}px Inter, Segoe UI, system-ui, sans-serif`;
    ctx.fillStyle = ds._centro.color || cssVar('--text') || '#172431';
    ctx.fillText(ds._centro.valor, x, y - (ds._centro.etiqueta ? t * 0.3 : 0));
    if (ds._centro.etiqueta) {
      ctx.font = `700 ${Math.max(10, t * 0.38)}px Inter, Segoe UI, system-ui, sans-serif`;
      ctx.fillStyle = cssVar('--muted') || '#687B8C';
      ctx.fillText(ds._centro.etiqueta, x, y + t * 0.6);
    }
    ctx.restore();
  },
};
// Gráficas con muchas categorías: en la tarjeta se ven unas cuantas barras (o meses) y el resto se
// desplaza; al ampliarla (pantalla completa) se ven todas. Pastel y dona no cambian.
function graficaDesplazable(canvas, config) {
  if (canvas.dataset.zoom) return;
  let inner = canvas.parentElement?.classList.contains('chart-inner') ? canvas.parentElement : null;
  const box = inner ? inner.parentElement : canvas.parentElement;
  if (!box) return;
  const tipos = [config.type, ...(config.data?.datasets || []).map((d) => d.type)].filter(Boolean);
  const n = config.data?.labels?.length || 0, horiz = config.options?.indexAxis === 'y';
  const conEjes = !tipos.some((t) => ['pie', 'doughnut', 'polarArea', 'radar', 'bubble', 'scatter'].includes(t));
  const paso = horiz ? 34 : tipos.includes('bar') ? 56 : 44;
  const disponible = horiz ? box.clientHeight : box.clientWidth;
  const necesario = n * paso + (horiz ? 70 : 90);
  const quitar = () => { if (inner) { inner.replaceWith(canvas); inner = null; } box.classList.remove('chart-desliza', 'chart-desliza-h', 'chart-desliza-v'); };
  if (!conEjes || !n || !disponible || necesario <= disponible + 8) { quitar(); return; }
  if (!inner) { inner = document.createElement('div'); inner.className = 'chart-inner'; canvas.replaceWith(inner); inner.append(canvas); }
  inner.style.cssText = horiz ? `position:relative;width:100%;height:${necesario}px` : `position:relative;height:100%;width:${necesario}px`;
  box.classList.add('chart-desliza', horiz ? 'chart-desliza-v' : 'chart-desliza-h');
  if (!box.dataset.desliza) {
    box.dataset.desliza = '1';
    box.addEventListener('scroll', () => { const v = box.classList.contains('chart-desliza-v'); box.classList.toggle('al-final', v ? box.scrollTop + box.clientHeight >= box.scrollHeight - 4 : box.scrollLeft + box.clientWidth >= box.scrollWidth - 4); }, { passive: true });
  }
}
// ---------- Plus de las gráficas (04/12/2026) ----------
// 1) Línea punteada de promedio (o de meta, si la gráfica trae options._meta) en barras y líneas de una serie.
// 2) Comparación con el periodo anterior junto al título cuando las categorías son meses.
// 3) La barra mayor resalta: las demás se suavizan un poco.
// 4) El recuadro de información dice qué porcentaje del total representa cada valor.
// Se desactivan por gráfica con options._sinPromedio, _sinComparar, _sinResaltar o dataset._sinTotal.
// (Chart.js descarta las opciones que empiezan con «_»: los complementos las leen de canvas.__ptCfg.)
const fmtG = (v) => new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 }).format(v);
const numerosG = (ds) => (ds?.data || []).map((v) => (v && typeof v === 'object' ? Number(v.y ?? v.x) : Number(v)));
const apiladaG = (chart) => !!(chart.options.scales?.x?.stacked || chart.options.scales?.y?.stacked);
function unaSerieG(chart) {
  const vis = chart.data.datasets.filter((d, i) => !chart.getDatasetMeta(i).hidden);
  return vis.length === 1 && !vis[0].stack && !apiladaG(chart) ? vis[0] : null;
}
const sinEjesG = (t) => ['pie', 'doughnut', 'polarArea', 'radar'].includes(t);
const lineaPromedio = {
  id: 'ptPromedio',
  afterDatasetsDraw(chart) {
    const o = chart.canvas.__ptCfg?.options || {};
    if (sinEjesG(chart.config.type) || o._sinPromedio) return;
    const ds = unaSerieG(chart); if (!ds) return;
    const vals = numerosG(ds).filter(Number.isFinite);
    const meta = Number(o._meta), hayMeta = o._meta !== undefined && Number.isFinite(meta);
    if (vals.length < 3 && !hayMeta) return;
    const v = hayMeta ? meta : vals.reduce((s, n) => s + n, 0) / vals.length;
    if (!hayMeta && !v) return;
    const horiz = chart.options.indexAxis === 'y', eje = horiz ? chart.scales.x : chart.scales.y;
    if (!eje) return;
    const p = eje.getPixelForValue(v), { left, right, top, bottom } = chart.chartArea;
    if (p < (horiz ? left : top) - 1 || p > (horiz ? right : bottom) + 1) return;
    const { ctx } = chart, z = chart.canvas.dataset.zoom ? 1.3 : 1;
    const col = hayMeta ? '#15A34A' : '#0F9488';
    ctx.save();
    ctx.setLineDash([6, 5]); ctx.lineWidth = 1.6; ctx.strokeStyle = col;
    ctx.beginPath(); if (horiz) { ctx.moveTo(p, top); ctx.lineTo(p, bottom); } else { ctx.moveTo(left, p); ctx.lineTo(right, p); } ctx.stroke();
    ctx.setLineDash([]);
    const txt = `${hayMeta ? 'Meta' : 'Promedio'} ${fmtG(v)}${ds._sufijo || ''}`;
    ctx.font = `700 ${10.5 * z}px Inter, Segoe UI, system-ui, sans-serif`;
    const w = ctx.measureText(txt).width + 14 * z, h = 18 * z;
    let x = horiz ? Math.min(p + 4, right - w) : left + 6, y = horiz ? top - h - 2 : p - h - 4;
    if (y < 0) y = horiz ? top : p + 4;
    ctx.fillStyle = col; ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2); else ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x + w / 2, y + h / 2 + 0.5);
    ctx.restore();
  },
};
const resaltaMayor = {
  id: 'ptMayor',
  afterDatasetsDraw(chart) {
    if (chart.config.type !== 'bar' || chart.canvas.__ptCfg?.options?._sinResaltar) return;
    const ds = unaSerieG(chart); if (!ds) return;
    const vals = numerosG(ds); if (vals.filter((n) => n > 0).length < 3) return;
    const max = Math.max(...vals.filter(Number.isFinite));
    if (vals.filter((n) => n === max).length > 1) return;
    const meta = chart.getDatasetMeta(chart.data.datasets.indexOf(ds));
    const { ctx } = chart, horiz = chart.options.indexAxis === 'y';
    const fondo = getComputedStyle(document.documentElement).getPropertyValue('--card').trim() || '#FFFFFF';
    ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = fondo;
    meta.data.forEach((el, i) => {
      if (vals[i] === max || !vals[i]) return;
      const p = el.getProps(['x', 'y', 'base', 'width', 'height'], true);
      if (horiz) ctx.fillRect(Math.min(p.x, p.base), p.y - p.height / 2, Math.abs(p.x - p.base), p.height);
      else ctx.fillRect(p.x - p.width / 2, Math.min(p.y, p.base), p.width, Math.abs(p.base - p.y));
    });
    ctx.restore();
  },
};
function etiquetaTooltip(c) {
  const ds = c.dataset, t = c.chart.config.type, dona = sinEjesG(t);
  const v = c.parsed && typeof c.parsed === 'object' ? (c.chart.options.indexAxis === 'y' ? c.parsed.x : c.parsed.y) : c.parsed;
  const nombre = dona ? c.label : ds.label || '';
  let s = ` ${nombre ? `${nombre}: ` : ''}${c.formattedValue}${ds._sufijo || ''}`;
  const vals = numerosG(ds).filter(Number.isFinite);
  const tot = vals.reduce((a, n) => a + n, 0);
  const aplica = !ds._sinTotal && !ds._porcentaje && !String(ds._sufijo || '').includes('%') && (dona || (ds.type || t) === 'bar') && vals.every((n) => n >= 0) && vals.length > 1;
  if (aplica && tot > 0 && Number(v) >= 0) s += ` · ${fmtG((Number(v) / tot) * 100)}% del total`;
  return s;
}
const MES_G = /^(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)[a-z]*\.?(\s|$|\d|-)|^\d{4}-\d{2}/i;
function comparativoGrafica(canvas, config) {
  if (canvas.dataset.zoom) return;
  const h = canvas.closest('.card')?.querySelector('.card-head h3, .card-head h2');
  if (!h) return;
  h.querySelector('.pt-delta')?.remove();
  if (config.options?._sinComparar || sinEjesG(config.type)) return;
  const labels = (config.data?.labels || []).map((l) => String(Array.isArray(l) ? l.join(' ') : l).trim());
  if (labels.length < 3 || !labels.slice(-3).every((l) => MES_G.test(l))) return;
  const vis = (config.data.datasets || []).filter((d) => !d.hidden);
  if (vis.length !== 1) return;
  const vals = numerosG(vis[0]), n = vals.length, a = vals[n - 1], b = vals[n - 2];
  if (!Number.isFinite(a) || !Number.isFinite(b)) return;
  const pct = b ? ((a - b) / Math.abs(b)) * 100 : null;
  const sube = a > b, igual = a === b;
  const s = document.createElement('span');
  s.className = `pt-delta ${igual ? 'igual' : sube ? 'sube' : 'baja'}`;
  s.title = `${labels[n - 1]}: ${fmtG(a)} · ${labels[n - 2]}: ${fmtG(b)}`;
  s.textContent = igual ? `= igual que ${labels[n - 2]}` : `${sube ? '▲' : '▼'} ${pct === null ? fmtG(Math.abs(a - b)) : `${fmtG(Math.abs(pct))}%`} vs. ${labels[n - 2]}`;
  h.append(s);
}
export function makeChart(canvas, config) {
  if (!window.Chart || !canvas) return null;
  canvas.__ptCfg = config;
  graficaDesplazable(canvas, config);
  const muted = cssVar('--muted') || '#687B8C', line = cssVar('--line') || '#E3EAEF', text = cssVar('--text') || '#172431';
  window.Chart.defaults.font.family = 'Inter, Segoe UI, system-ui, sans-serif';
  window.Chart.defaults.color = muted;
  const horiz = config.options?.indexAxis === 'y';
  const tipo = config.type;
  config.data.datasets.forEach((d) => {
    // Pastel y dona: la separación entre segmentos toma el color de la tarjeta (sin bordes blancos en modo oscuro)
    if (['pie', 'doughnut'].includes(tipo)) {
      d.borderColor = cssVar('--card') || '#fff'; d._bordeTarjeta = true;
      d.borderWidth = 3; d.hoverOffset = 8;
      if (tipo === 'doughnut') d.borderRadius = 6;
      return;
    }
    // Barras con degradado (el color base se guarda en _color: la gráfica ampliada copia los datos como JSON)
    if ((d.type || tipo) === 'bar') {
      if (d._color === undefined) d._color = d.backgroundColor;
      // Lee _color al dibujar: restyleCharts puede cambiarlo con el tema (_colores)
      d.backgroundColor = (c) => degradadoBarra(c, c.dataset._color, horiz);
      d.hoverBackgroundColor = (c) => colorDe(c.dataset._color, c.dataIndex);
      d.borderRadius = d.stack ? 4 : 8;
      d.borderSkipped = d.stack ? 'middle' : 'start';
      return;
    }
    // Línea principal: área sombreada bajo la curva y puntos con aro del color de la tarjeta
    if ((d.type || tipo) === 'line' && d._area) {
      if (d._color === undefined) d._color = d.borderColor;
      const col = d._color;
      d.fill = 'start';
      d.backgroundColor = (c) => degradadoArea(c, col);
      d.pointBorderColor = cssVar('--card') || '#fff'; d._bordeTarjeta = true;
      d.pointBorderWidth = 2;
    }
  });
  // Contenedores angostos (celular): marcas más pequeñas y menos etiquetas
  const angosto = (canvas.parentElement?.clientWidth || 999) < 420 && !canvas.dataset.zoom;
  const ejes = { grid: { color: line, drawTicks: false }, ticks: { color: muted, precision: 0, padding: 8, font: { size: angosto ? 10.5 : 11, weight: '500' }, ...(angosto ? { maxTicksLimit: 5 } : {}) }, border: { display: false, dash: [4, 4] } };
  // Leyenda solo con dos series o más (o segmentos de pastel), salvo que la gráfica indique otra cosa
  const leyendaAuto = ['pie', 'doughnut'].includes(tipo) || config.data.datasets.length > 1;
  const ox = config.options?.scales?.x || {}, oy = config.options?.scales?.y || {};
  const c = new window.Chart(canvas, {
    ...config,
    plugins: [...(config.plugins || []), lineaPromedio, resaltaMayor, etiquetasDatos, centroDona],
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: { duration: 750, easing: 'easeOutCubic' },
      transitions: { active: { animation: { duration: 160 } } },
      ...(config.options?.interaction ? { interaction: config.options.interaction } : {}),
      layout: config.options?.layout || { padding: { top: 12, right: 10, bottom: 2, left: 4 } },
      plugins: {
        legend: { display: leyendaAuto, labels: { color: text, boxWidth: 8, boxHeight: 8, usePointStyle: true, pointStyle: 'circle', padding: 14, font: { size: 11.5, weight: '600' } }, ...(config.options?.plugins?.legend || {}) },
        tooltip: {
          backgroundColor: 'rgba(17, 17, 19, .96)', titleColor: '#FFFFFF', bodyColor: '#E2E2E5',
          titleFont: { size: 12.5, weight: '700' }, bodyFont: { size: 12, weight: '500' },
          padding: { x: 12, y: 10 }, cornerRadius: 10, caretSize: 6, boxPadding: 6, usePointStyle: true, animation: { duration: 140 },
          borderColor: 'rgba(255, 255, 255, .14)', borderWidth: 1,
          callbacks: { label: etiquetaTooltip },
          ...(config.options?.plugins?.tooltip || {}),
        },
      },
      scales: ['doughnut', 'pie'].includes(tipo) ? {} : {
        x: { ...ejes, ...ox, grid: { ...ejes.grid, display: horiz || tipo === 'line', ...(ox.grid || {}) }, ticks: { ...ejes.ticks, ...(ox.ticks || {}) } },
        y: { ...ejes, beginAtZero: true, ...oy, grid: { ...ejes.grid, display: !horiz, ...(oy.grid || {}) }, ticks: { ...ejes.ticks, ...(oy.ticks || {}) } },
      },
      ...(config.options?.indexAxis ? { indexAxis: config.options.indexAxis } : {}),
      ...(tipo === 'doughnut' ? { cutout: '66%' } : {}),
    },
  });
  charts.add(c);
  comparativoGrafica(canvas, config);
  chartConfigs.set(c, config);
  // El recuadro de información se oculta al salir de la gráfica (no se queda fijo)
  const ocultar = () => { try { c.setActiveElements([]); c.tooltip?.setActiveElements([], { x: 0, y: 0 }); c.update('none'); } catch { /* gráfica destruida */ } };
  canvas.addEventListener('mouseleave', ocultar);
  canvas.addEventListener('pointerleave', ocultar);
  canvas.addEventListener('blur', ocultar);
  return c;
}
// Cambio de tema inmediato: re-colorea las gráficas sin volver a consultar datos
export function restyleCharts() {
  const muted = cssVar('--muted'), line = cssVar('--line'), text = cssVar('--text');
  charts.forEach((c) => {
    try {
      const o = c.options;
      if (o.plugins?.legend?.labels) o.plugins.legend.labels.color = text;
      // _colores: función que devuelve los colores de categoría del tema actual
      c.data.datasets.forEach((d) => { if (typeof d._colores === 'function') d._color = d._colores(); });
      c.data.datasets.forEach((d) => { if (!d._bordeTarjeta) return; if (['pie', 'doughnut'].includes(c.config.type)) d.borderColor = cssVar('--card'); else d.pointBorderColor = cssVar('--card'); });
      for (const s of Object.values(o.scales || {})) {
        if (s.ticks) s.ticks.color = muted;
        if (s.grid) s.grid.color = line;
      }
      c.update('none');
    } catch { /* gráfica ya destruida */ }
  });
}
export function destroyCharts() { charts.forEach((c) => { try { c.destroy(); } catch { /* ya destruida */ } }); charts.clear(); }

// ---------- Gráfica ampliada ----------
// Al tocar o hacer clic en una gráfica se abre sola, en grande, sobre un fondo
// limpio (útil para tomar captura) y con la opción de guardarla como imagen.
let zoomAbierto = null;
export function ampliarGrafica(canvas) {
  const orig = window.Chart?.getChart(canvas);
  const config = orig && chartConfigs.get(orig);
  if (!config || zoomAbierto) return;
  const card = canvas.closest('.card');
  const titulo = card?.querySelector('.card-head h3')?.textContent.trim() || canvas.getAttribute('aria-label') || 'Gráfica';
  const sub = card?.querySelector('.card-head p')?.textContent.trim() || '';
  const total = card?.querySelector('.card-head .total-badge')?.textContent.trim() || '';
  const ov = document.createElement('div');
  ov.className = 'chart-zoom';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-modal', 'true');
  ov.setAttribute('aria-label', titulo);
  ov.innerHTML = `
    <div class="cz-card">
      <div class="cz-head">
        <div class="cz-tit"><h2>${esc(titulo)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}${total ? `<span class="total-badge">${esc(total)}</span>` : ''}</div>
        <div class="cz-acts">
          <button type="button" class="btn secondary" data-cz="png">${icon('image-down')} <span>Guardar imagen</span></button>
          <button type="button" class="icon-btn" data-cz="cerrar" aria-label="Cerrar" title="Cerrar (Esc)">${icon('x')}</button>
        </div>
      </div>
      <div class="cz-body"><canvas data-zoom="1" role="img" aria-label="${esc(titulo)}"></canvas></div>
      <div class="cz-pie"><span>Liberación de producto · Pet's Table</span><span class="cz-girar">${icon('smartphone')} Gira el teléfono para verla más grande</span></div>
    </div>`;
  document.body.appendChild(ov);
  document.body.classList.add('modal-open');
  refreshIcons();
  const cfg = { ...config, data: JSON.parse(JSON.stringify(config.data)) };
  cfg.data.datasets?.forEach((d) => { if (d.maxBarThickness) d.maxBarThickness = Math.round(d.maxBarThickness * 1.8); });
  const zc = makeChart(ov.querySelector('canvas'), cfg);
  charts.delete(zc);
  // Letras más grandes en la vista ampliada
  try {
    for (const s of Object.values(zc.options.scales || {})) if (s.ticks) s.ticks.font = { size: 14, weight: '600' };
    if (zc.options.plugins?.legend?.labels) zc.options.plugins.legend.labels.font = { size: 14 };
    zc.update('none');
  } catch { /* opciones no disponibles */ }
  const cerrar = () => {
    document.removeEventListener('keydown', onKey);
    try { zc.destroy(); } catch { /* ya destruida */ }
    ov.remove();
    if (!document.querySelector('.modal')) document.body.classList.remove('modal-open');
    zoomAbierto = null;
    canvas.focus?.();
  };
  const onKey = (e) => { if (e.key === 'Escape') cerrar(); };
  document.addEventListener('keydown', onKey);
  ov.addEventListener('click', (e) => {
    if (e.target === ov || e.target.closest('[data-cz="cerrar"]')) cerrar();
    else if (e.target.closest('[data-cz="png"]')) guardarGrafica(zc, titulo, [sub, total].filter(Boolean).join(' · '));
  });
  zoomAbierto = cerrar;
  ov.querySelector('[data-cz="cerrar"]').focus();
}
export function cerrarGraficaAmpliada() { zoomAbierto?.(); }
window.addEventListener('hashchange', () => zoomAbierto?.());

// Imagen PNG con título, subtítulo y la gráfica sobre fondo sólido
async function guardarGrafica(chart, titulo, sub) {
  const src = chart.canvas, esc2 = 2;
  const w = src.width, h = src.height, pad = 24 * esc2, top = (sub ? 78 : 56) * esc2;
  const c = document.createElement('canvas');
  c.width = w + pad * 2; c.height = h + top + pad;
  const ctx = c.getContext('2d');
  ctx.fillStyle = cssVar('--card') || '#FFFFFF';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = cssVar('--text') || '#172431';
  ctx.font = `800 ${22 * esc2}px Inter, Segoe UI, system-ui, sans-serif`;
  ctx.textBaseline = 'top';
  ctx.fillText(titulo, pad, pad);
  if (sub) {
    ctx.fillStyle = cssVar('--muted') || '#687B8C';
    ctx.font = `500 ${14 * esc2}px Inter, Segoe UI, system-ui, sans-serif`;
    ctx.fillText(sub, pad, pad + 32 * esc2);
  }
  ctx.drawImage(src, pad, top);
  const nombre = `${titulo.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'grafica'}.png`;
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  if (!blob) { toast('No se pudo generar la imagen.', 'error'); return; }
  const file = new File([blob], nombre, { type: 'image/png' });
  // En celulares: compartir / guardar en fotos; en computadora: descarga directa
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: titulo }); return; } catch (err) { if (err?.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast('Imagen de la gráfica guardada.', 'success');
}
document.addEventListener('click', (e) => {
  const box = e.target.closest('.chart-box');
  const cv = box?.querySelector('canvas');
  if (cv && !e.target.closest('.chart-zoom')) ampliarGrafica(cv);
});
// En pantallas táctiles, tocar fuera de una gráfica oculta su recuadro de información
document.addEventListener('pointerdown', (e) => {
  if (e.target.closest?.('canvas')) return;
  charts.forEach((c) => { try { if (c.tooltip?.getActiveElements?.().length) { c.setActiveElements([]); c.tooltip.setActiveElements([], { x: 0, y: 0 }); c.update('none'); } } catch { /* destruida */ } });
}, true);
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.chart-box')) { e.preventDefault(); const cv = e.target.querySelector('canvas'); if (cv) ampliarGrafica(cv); }
});


// ---------- Exportación de archivos ----------
// Lee todas las filas de una consulta en páginas de 1,000 (límite del servidor)
export async function fetchAll(build, max = 50000) {
  const out = [];
  for (let from = 0; from < max; from += 1000) {
    const { data, error } = await build().range(from, from + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) break;
  }
  return out;
}
// CSV compatible con Excel (UTF-8 con BOM, separado por comas)
export function toCSV(rows, cols) {
  const cell = (v) => {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') return String(v);
    // Evita que Excel interprete texto como fórmula
    const s = /^[=+\-@\t\r]/.test(String(v)) ? `'${v}` : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '﻿' + [cols.map((c) => cell(c.label)).join(','), ...rows.map((r) => cols.map((c) => cell(c.get(r))).join(','))].join('\r\n');
}
// ---------- Exportar a Excel (.xlsx sin librerías) ----------
// Toda descarga CSV sale como libro .xlsx: encabezado verde fijo, filtro y anchos de columna.
// Se abre en Excel y en Google Sheets (Archivo › Importar o subiéndolo a Drive).
export function descargar(nombre, contenido, tipo = 'text/csv;charset=utf-8') {
  if (typeof contenido === 'string' && /^text\/csv/.test(tipo)) {
    contenido = xlsxDeFilas(csvAFilas(contenido), String(nombre).replace(/\.csv$/i, ''));
    nombre = String(nombre).replace(/\.csv$/i, '') + '.xlsx';
    tipo = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  }
  const url = URL.createObjectURL(contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
// Lee el CSV que arma toCSV (comillas dobles, BOM, «'» que evita fórmulas)
export function csvAFilas(t) {
  t = String(t).replace(/^﻿/, '');
  const filas = []; let fila = [], c = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { fila.push(c); c = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; fila.push(c); filas.push(fila); fila = []; c = ''; }
    else c += ch;
  }
  if (c !== '' || fila.length) { fila.push(c); filas.push(fila); }
  return filas.map((f) => f.map((v) => (/^'[=+\-@\t\r]/.test(v) ? v.slice(1) : v)));
}
const XLSX_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function xlsxZip(archivos) {
  const enc = new TextEncoder(); const partes = []; const central = []; let pos = 0;
  const u16 = (v) => [v & 255, (v >>> 8) & 255]; const u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  for (const [ruta, texto] of archivos) {
    const nom = enc.encode(ruta); const dat = enc.encode(texto);
    let crc = 0xFFFFFFFF; for (let i = 0; i < dat.length; i++) crc = XLSX_CRC[(crc ^ dat[i]) & 255] ^ (crc >>> 8); crc = (crc ^ 0xFFFFFFFF) >>> 0;
    const comun = [...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(dat.length), ...u32(dat.length), ...u16(nom.length), ...u16(0)];
    const loc = new Uint8Array([...u32(0x04034B50), ...comun]);
    partes.push(loc, nom, dat);
    central.push(new Uint8Array([...u32(0x02014B50), ...u16(20), ...comun, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(pos)]), nom);
    pos += loc.length + nom.length + dat.length;
  }
  const tam = central.reduce((s, p) => s + p.length, 0);
  const fin = new Uint8Array([...u32(0x06054B50), ...u16(0), ...u16(0), ...u16(archivos.length), ...u16(archivos.length), ...u32(tam), ...u32(pos), ...u16(0)]);
  return new Blob([...partes, ...central, fin], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
export function xlsxDeFilas(filas, hoja = 'Datos') {
  const x = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const col = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const nCols = Math.max(1, ...filas.map((f) => f.length));
  const anchos = Array.from({ length: nCols }, (_, j) => Math.min(60, Math.max(10, ...filas.slice(0, 400).map((f) => String(f[j] ?? '').length + 2))));
  const esNum = (v) => /^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(v);
  const filasXml = filas.map((f, i) => `<row r="${i + 1}">${f.map((v, j) => {
    const ref = `${col(j)}${i + 1}`; const s = i === 0 ? ' s="1"' : '';
    if (v === '' || v == null) return i === 0 ? `<c r="${ref}"${s}/>` : '';
    if (i > 0 && esNum(v)) return `<c r="${ref}"><v>${v}</v></c>`;
    return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`;
  }).join('')}</row>`).join('');
  const ult = `${col(nCols - 1)}${Math.max(1, filas.length)}`;
  const nombreHoja = x(String(hoja).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Datos');
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${anchos.map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${filasXml}</sheetData>${filas.length > 1 ? `<autoFilter ref="A1:${ult}"/>` : ''}</worksheet>`;
  const estilos = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF188038"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>';
  return xlsxZip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${nombreHoja}" sheetId="1" r:id="rId1"/></sheets>${filas.length > 1 ? `<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${nombreHoja.replace(/'/g, "''")}'!$A$1:$${col(nCols - 1)}$${filas.length}</definedName></definedNames>` : ''}</workbook>`],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml', sheet],
    ['xl/styles.xml', estilos],
  ]);
}
// Ícono de Google Sheets para los botones de exportar (hoja verde con su cuadrícula blanca)
export const ICONO_SHEETS = '<svg class="ico-sheets" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 2H6.2A2.2 2.2 0 0 0 4 4.2v15.6A2.2 2.2 0 0 0 6.2 22h11.6a2.2 2.2 0 0 0 2.2-2.2V7.5Z" fill="#0F9D58"/><path d="M14.5 2v4.3c0 .7.5 1.2 1.2 1.2H20Z" fill="#87CEAC"/><path d="M7.6 10.6h8.8v7.2H7.6Zm1.3 1.3v1.6h2.4v-1.6Zm3.7 0v1.6h2.5v-1.6Zm-3.7 2.9v1.7h2.4v-1.7Zm3.7 0v1.7h2.5v-1.7Z" fill="#fff"/></svg>';

// ---------- Fotos de usuario ----------
// Avatar con foto (si existe) y respaldo de iniciales cuando la imagen no carga
export function avatarHTML(nombre, fotoUrl, cls = '') {
  const ini = esc(initials(nombre));
  if (fotoUrl && /^https:\/\//.test(fotoUrl)) {
    return `<span class="avatar has-img ${cls}" data-ini="${ini}"><img src="${esc(fotoUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer"></span>`;
  }
  return `<span class="avatar ${cls}">${ini}</span>`;
}
document.addEventListener('error', (e) => {
  const img = e.target;
  if (img?.tagName === 'IMG' && img.parentElement?.classList.contains('avatar')) {
    const span = img.parentElement; span.classList.remove('has-img'); span.textContent = span.dataset.ini || '?';
  }
}, true);

export const FOTO_MAX_MB = 5;
// Recorta al centro, reduce a 320×320 y convierte a JPEG antes de subir (fotos ligeras)
export async function prepararFoto(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('La foto debe ser JPG, PNG o WEBP.');
  if (file.size > FOTO_MAX_MB * 1024 * 1024) throw new Error(`La foto no debe superar ${FOTO_MAX_MB} MB.`);
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('No se pudo leer la imagen.')); i.src = url; });
    const s = Math.min(img.naturalWidth, img.naturalHeight), size = 320;
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
    return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('No se pudo procesar la imagen.'))), 'image/jpeg', 0.86));
  } finally { URL.revokeObjectURL(url); }
}
// Cada foto va en la carpeta del usuario dueño: avatares_brom/<uid>/<aleatorio>.jpg
export async function subirFoto(blob, uid = state.session?.user?.id) {
  const path = `${uid}/${crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2)}.jpg`;
  const { error } = await sb.storage.from('avatares_brom').upload(path, blob, { contentType: 'image/jpeg', upsert: false, cacheControl: '31536000' });
  if (error) throw /bucket not found/i.test(error.message) ? new Error('El almacenamiento de fotos todavía no está habilitado. Solicítalo al administrador del sistema.') : error;
  return sb.storage.from('avatares_brom').getPublicUrl(path).data.publicUrl;
}
// Borra una foto anterior solo si pertenece al bucket propio (nunca toca "avatares")
export async function borrarFotoPropia(url) {
  const m = /\/storage\/v1\/object\/public\/avatares_brom\/(.+)$/.exec(url || '');
  if (m) await sb.storage.from('avatares_brom').remove([decodeURIComponent(m[1])]).catch(() => {});
}
// Fotos históricas del bucket público "avatares" (compartido, solo lectura) para
// los perfiles que aún no tienen foto_url propia.
const FOTOS_HISTORICAS = {
  'javier.martinez@petstable.mx': 'Javier.png', 'nelisa.ramirez@petstable.mx': 'Nelisa.png',
  'camila@petstable.mx': 'Camila.png', 'rafa@petstable.mx': 'Rafael.png', 'eduardo@petstable.mx': 'Eduardo.png',
};
export function fotoDe(u) {
  if (u?.foto_url) return u.foto_url;
  const f = FOTOS_HISTORICAS[String(u?.correo || '').toLowerCase()];
  return f ? `${cfg.SUPABASE_URL}/storage/v1/object/public/avatares/${f}` : null;
}

// ---------- Menús desplegables con el estilo del sistema ----------
// Reemplaza visualmente <select> y <input list> por un menú propio. El control
// original se conserva (oculto) para validación, FormData y eventos "change".
const CHEVRON = '<svg class="cs-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
let csAbierto = null;
function csCerrar(enfocar = false) {
  if (!csAbierto) return;
  const { panel, anchor } = csAbierto;
  panel.remove(); anchor.setAttribute('aria-expanded', 'false');
  csAbierto = null;
  if (enfocar) anchor.focus();
}
function csUbicar(panel, anchor) {
  const r = anchor.getBoundingClientRect();
  const alto = Math.min(panel.scrollHeight, 300);
  const abajo = innerHeight - r.bottom;
  panel.style.width = `${Math.max(r.width, 200)}px`;
  panel.style.left = `${Math.max(8, Math.min(r.left, innerWidth - 8 - Math.max(r.width, 200)))}px`;
  if (abajo < alto + 12 && r.top > abajo) { panel.style.top = ''; panel.style.bottom = `${innerHeight - r.top + 6}px`; }
  else { panel.style.bottom = ''; panel.style.top = `${r.bottom + 6}px`; }
}
const sinAcentos = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// Mientras se escribe en el buscador del menú, el teclado del celular cambia el tamaño
// de la ventana y desplaza la página: en ese caso el menú se reacomoda en lugar de cerrarse
// (cerrarlo provocaba un ciclo abrir/cerrar con el teclado).
const csEscribiendo = () => !!csAbierto?.buscador && document.activeElement === csAbierto.buscador;
// items: [{ value, label, disabled, selected }]; onPick(value); buscar: muestra un buscador arriba
function csAbrir(anchor, items, onPick, { buscar = false } = {}) {
  csCerrar();
  if (!items.length) return;
  const panel = document.createElement('div');
  panel.className = `cs-panel${buscar ? ' cs-con-buscador' : ''}`; panel.setAttribute('role', 'listbox');
  panel.innerHTML = (buscar ? `<div class="cs-buscar"><input type="search" placeholder="Buscar…" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-label="Buscar en la lista"></div>` : '')
    + items.map((it, i) => `<div class="cs-opt ${it.selected ? 'sel' : ''} ${it.disabled ? 'dis' : ''} ${it.ph ? 'ph' : ''}" role="option" data-i="${i}" aria-selected="${it.selected ? 'true' : 'false'}" ${it.disabled ? 'aria-disabled="true"' : ''}>
      <span class="cs-lbl">${it.ico ? icoOpcion(it.ico) : ""}${esc(it.label)}</span>${it.selected ? CHECK : ''}</div>`).join('')
    + (buscar ? '<div class="cs-vacio hidden">Sin coincidencias.</div>' : '');
  document.body.appendChild(panel);
  if (items.some((x) => x.ico)) refreshIcons();
  csUbicar(panel, anchor);
  anchor.setAttribute('aria-expanded', 'true');
  const opts = [...panel.querySelectorAll('.cs-opt')];
  let visibles = items.map((_, i) => i);
  let hl = Math.max(0, items.findIndex((x) => x.selected));
  const pintar = (desplazar = true) => {
    opts.forEach((o, i) => o.classList.toggle('hl', i === hl));
    if (desplazar) opts[hl]?.scrollIntoView({ block: 'nearest' });
  };
  pintar();
  const elegir = (i) => { const it = items[i]; if (!it || it.disabled) return; csCerrar(true); onPick(it.value); };
  const mover = (d) => {
    const pos = visibles.indexOf(hl);
    let p = pos < 0 ? (d > 0 ? -1 : visibles.length) : pos;
    do { p += d; } while (p >= 0 && p < visibles.length && items[visibles[p]].disabled);
    if (p >= 0 && p < visibles.length) { hl = visibles[p]; pintar(); }
  };
  let buscador = null;
  if (buscar) {
    buscador = panel.querySelector('.cs-buscar input');
    buscador.addEventListener('input', () => {
      const q = sinAcentos(buscador.value.trim());
      const palabras = q.split(/\s+/).filter(Boolean);
      visibles = [];
      items.forEach((it, i) => {
        const ok = !it.ph && palabras.every((w) => sinAcentos(it.label).includes(w));
        const mostrar = !q || ok;
        opts[i].classList.toggle('hidden', !mostrar);
        if (mostrar) visibles.push(i);
      });
      panel.querySelector('.cs-vacio').classList.toggle('hidden', visibles.length > 0);
      if (!visibles.includes(hl)) hl = visibles.find((i) => !items[i].disabled) ?? -1;
      pintar(false);
      panel.scrollTop = 0;
    });
    // Solo en computadora se enfoca el buscador al abrir; en celular/tableta el teclado
    // aparece únicamente si la persona toca el buscador.
    if (matchMedia('(pointer: fine)').matches) buscador.focus({ preventScroll: true });
  }
  // Evita que el botón pierda el foco al tocar una opción (pero sí deja enfocar el buscador)
  panel.addEventListener('mousedown', (e) => { if (e.target !== buscador) e.preventDefault(); });
  panel.addEventListener('click', (e) => { const o = e.target.closest('.cs-opt'); if (o) elegir(Number(o.dataset.i)); });
  csAbierto = {
    panel, anchor, buscador,
    key: (e) => {
      const enBuscador = e.target === buscador;
      if (e.key === 'ArrowDown') { e.preventDefault(); mover(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); mover(-1); }
      else if (e.key === 'Enter') { e.preventDefault(); elegir(hl); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); csCerrar(true); }
      else if (e.key === 'Tab') csCerrar();
      else if (!enBuscador && e.key.length === 1 && /\S/.test(e.key) && anchor.tagName !== 'INPUT') {
        if (buscador) { buscador.focus({ preventScroll: true }); return; }
        const k = e.key.toLowerCase();
        const j = items.findIndex((it, i) => i > hl && !it.disabled && it.label.toLowerCase().startsWith(k));
        const j2 = j >= 0 ? j : items.findIndex((it) => !it.disabled && it.label.toLowerCase().startsWith(k));
        if (j2 >= 0) { hl = j2; pintar(); }
      }
    },
  };
}
document.addEventListener('mousedown', (e) => {
  if (csAbierto && !csAbierto.panel.contains(e.target) && !csAbierto.anchor.contains(e.target)) csCerrar();
}, true);
document.addEventListener('scroll', (e) => {
  if (!csAbierto || csAbierto.panel.contains(e.target)) return;
  if (csEscribiendo()) csUbicar(csAbierto.panel, csAbierto.anchor); else csCerrar();
}, true);
window.addEventListener('resize', () => {
  if (csEscribiendo()) csUbicar(csAbierto.panel, csAbierto.anchor); else csCerrar();
});
document.addEventListener('keydown', (e) => {
  if (csAbierto && (e.target === csAbierto.anchor || (csAbierto.buscador && e.target === csAbierto.buscador))) csAbierto.key(e);
}, true);

const valueDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
const indexDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');
function mejorarSelect(sel) {
  if (sel._cs || sel.multiple || sel.size > 1 || 'native' in sel.dataset) return;
  const wrap = document.createElement('div');
  wrap.className = 'cs';
  if (sel.style.cssText) { wrap.style.cssText = sel.style.cssText; sel.style.cssText = ''; }
  sel.parentNode.insertBefore(wrap, sel);
  wrap.appendChild(sel);
  sel.classList.add('cs-native'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'cs-btn';
  btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
  const lab = sel.id ? document.querySelector(`label[for="${CSS.escape(sel.id)}"]`) : null;
  btn.setAttribute('aria-label', sel.getAttribute('aria-label') || lab?.textContent.replace('*', '').trim() || 'Seleccionar');
  wrap.appendChild(btn);
  const sync = () => {
    const o = sel.options[sel.selectedIndex];
    btn.innerHTML = `<span class="cs-val ${!sel.value ? 'ph' : ''}">${o?.dataset.ico ? icoOpcion(o.dataset.ico) : ''}${esc(o ? o.textContent : '—')}</span>${CHEVRON}`;
    if (o?.dataset.ico) refreshIcons();
    btn.disabled = sel.disabled;
  };
  // Reflejar cambios hechos por código (value / selectedIndex / opciones / disabled)
  Object.defineProperty(sel, 'value', { configurable: true, get() { return valueDesc.get.call(this); }, set(v) { valueDesc.set.call(this, v); sync(); } });
  Object.defineProperty(sel, 'selectedIndex', { configurable: true, get() { return indexDesc.get.call(this); }, set(v) { indexDesc.set.call(this, v); sync(); } });
  new MutationObserver(sync).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'selected'] });
  sel.addEventListener('change', sync);
  btn.addEventListener('click', () => {
    if (csAbierto?.anchor === btn) { csCerrar(); return; }
    const items = [...sel.options].filter((o) => !o.hidden).map((o) => ({
      value: o.value, label: o.textContent, ico: o.dataset.ico, disabled: o.disabled, selected: o.index === sel.selectedIndex, ph: o.value === '',
    }));
    csAbrir(btn, items, (v) => {
      valueDesc.set.call(sel, v); sync();
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }, { buscar: 'buscar' in sel.dataset });
  });
  btn.addEventListener('keydown', (e) => {
    if (!csAbierto && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); btn.click(); }
  });
  sel._cs = { btn, sync };
  sync();
}
function mejorarDatalist(inp) {
  if (inp._cs) return;
  const dl = document.getElementById(inp.getAttribute('list'));
  if (!dl) return;
  inp.removeAttribute('list');
  inp.setAttribute('autocomplete', 'off');
  inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-expanded', 'false');
  inp.parentElement.classList.add('cs-dl');
  // Al entrar al campo se muestran todas las opciones; al escribir, solo las que coinciden
  const mostrar = (todo = false) => {
    const q = todo === true ? '' : inp.value.trim().toLowerCase();
    const items = [...dl.options].map((o) => ({ value: o.value, label: o.label && o.label !== o.value ? `${o.value} · ${o.label}` : o.value }))
      .filter((it) => !q || it.label.toLowerCase().includes(q));
    if (!items.length || (items.length === 1 && items[0].value.toLowerCase() === q)) { if (csAbierto?.anchor === inp) csCerrar(); return; }
    csAbrir(inp, items.slice(0, 50), (v) => {
      inp.value = v;
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      setTimeout(() => csCerrar(), 0);
    });
  };
  inp.addEventListener('focus', () => mostrar(true));
  inp.addEventListener('click', () => { if (csAbierto?.anchor !== inp) mostrar(true); });
  inp.addEventListener('input', (e) => { if (e.isTrusted) mostrar(); });
  inp.addEventListener('keydown', (e) => { if (!csAbierto && e.key === 'ArrowDown') { e.preventDefault(); mostrar(true); } });
  inp._cs = { mostrar };
}
export function mejorarControles(root = document) {
  root.querySelectorAll?.('select').forEach(mejorarSelect);
  root.querySelectorAll?.('input[list]').forEach(mejorarDatalist);
}
new MutationObserver((muts) => {
  for (const m of muts) for (const n of m.addedNodes) {
    if (n.nodeType !== 1) continue;
    if (n.tagName === 'SELECT') mejorarSelect(n);
    else if (n.tagName === 'INPUT' && n.hasAttribute('list')) mejorarDatalist(n);
    else mejorarControles(n);
  }
}).observe(document.documentElement, { childList: true, subtree: true });
// Un clic en la etiqueta de un select mejorado enfoca su botón
document.addEventListener('click', (e) => {
  const lab = e.target.closest('label[for]');
  const c = lab && document.getElementById(lab.htmlFor);
  if (c?._cs?.btn) { e.preventDefault(); c._cs.btn.focus(); }
});



// ---------- Avisos (campana del sistema, notificaciones push y correo) ----------
// Los avisos se generan en la base de datos al guardar; después de guardar, el
// sitio pide a la Edge Function notificar_brom que los envíe por push y correo.
// Si falla, el aviso igual queda en la campana.
export function avisar() {
  try { sb.functions.invoke('notificar_brom', { body: { accion: 'enviar' } }).then(() => ganchos.refrescarAvisos?.()).catch(() => {}); } catch { /* sin conexión */ }
}
function b64uToUint8(s) {
  const pad = '='.repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
// Registro del service worker de esta app (alcance / sola, /liberacion/ en el portal). getRegistration
// devolvería el del portal si el de la app aún no existe, por eso se compara el alcance.
export async function registroPropio() {
  if (EN_PORTAL) return registroEnPortal; // dentro del portal: puente del portal
  const reg = await navigator.serviceWorker.getRegistration(BASE);
  return reg && reg.scope === location.origin + BASE ? reg : null;
}
export const push = {
  soportado: () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext,
  esIOS: () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  instalada: () => window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || window.navigator.standalone === true,
  async suscripcion() {
    if (!push.soportado()) return null;
    const reg = await registroPropio();
    return reg ? reg.pushManager.getSubscription() : null;
  },
  // 'no-soportado' | 'instalar' (iOS sin instalar) | 'bloqueado' | 'activo' | 'inactivo'
  async estado() {
    if (push.esIOS() && !push.instalada()) return 'instalar';
    if (!push.soportado()) return 'no-soportado';
    if (Notification.permission === 'denied') return 'bloqueado';
    await push._sync;
    return (await push.suscripcion()) && Notification.permission === 'granted' ? 'activo' : 'inactivo';
  },
  // Vincula la suscripción del dispositivo a la cuenta con sesión
  async guardar(sub) {
    const j = sub.toJSON();
    const { error } = await sb.rpc('brom_vincular_push', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_dispositivo: navigator.userAgent.slice(0, 200) });
    if (error) throw error;
  },
  async activar() {
    if (!push.soportado()) throw new Error('Este navegador no admite notificaciones.');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error('No se concedió el permiso de notificaciones.');
    prefs.del('brom.push.off');
    await push.suscribir();
  },
  async suscribir() {
    const reg = EN_PORTAL ? registroEnPortal : await navigator.serviceWorker.register('sw.js', { scope: './' });
    if (!EN_PORTAL) await navigator.serviceWorker.ready;
    let { data: pub } = await sb.rpc('brom_vapid_publica');
    if (!pub) {
      const r = await sb.functions.invoke('notificar_brom', { body: { accion: 'init' } });
      pub = r.data?.publica;
    }
    if (!pub) throw new Error('No se pudo obtener la clave de notificaciones. Intenta más tarde.');
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToUint8(pub) });
    await push.guardar(sub);
  },
  async desactivar() {
    prefs.set('brom.push.off', '1');
    const sub = await push.suscripcion();
    if (sub) {
      await sb.from('brom_push_subs').delete().eq('endpoint', sub.endpoint);
      await sub.unsubscribe().catch(() => {});
    }
  },
  // Al iniciar sesión: si ya se concedió el permiso, vincula el dispositivo a quien entra
  sincronizar() {
    push._sync = (async () => {
      try {
        if (!push.soportado() || Notification.permission !== 'granted' || prefs.get('brom.push.off') === '1') return;
        if (push.esIOS() && !push.instalada()) return;
        const sub = await push.suscripcion();
        if (sub) await push.guardar(sub); else await push.suscribir();
      } catch { /* silencioso */ }
    })();
    return push._sync;
  },
};
// Ícono y color de cada tipo de aviso (campana)
export const TIPOS_AVISO = {
  captura_pendiente: { ico: 'clipboard-pen', color: '#F59E0B', label: 'Captura pendiente' },
  area_capturada: { ico: 'clipboard-check', color: '#0891B2', label: 'Área capturada' },
  listo_liberar: { ico: 'badge-check', color: '#16A34A', label: 'Listo para liberar' },
  no_conforme: { ico: 'triangle-alert', color: '#DC2626', label: 'No conforme' },
  liberado: { ico: 'file-check-2', color: '#2563EB', label: 'Lote liberado' },
  prueba: { ico: 'bell-ring', color: '#7C3AED', label: 'Prueba' },
};
export function navigate(hash) { if (location.hash !== hash) location.hash = hash; else window.dispatchEvent(new HashChangeEvent('hashchange')); }

// ---------- Notificaciones dentro del Portal Pet's Table ----------
// Dentro del portal el dispositivo tiene UNA sola suscripción push: la del service worker del portal
// (/sw.js, alcance /), que funciona aunque solo esté instalado el portal (también en iPhone). Esta app
// pide al portal un «puente» (función notificar_portal) y lo guarda en su propia tabla como si fuera
// una suscripción normal: su función de envío no cambia y el portal reenvía el aviso a /<app>/#/….
// registroPropio() devuelve registroEnPortal, que ofrece las mismas operaciones de pushManager.
const PORTAL_APP = BASE.replace(/\//g, '');
const K_PUENTE = `portal.push.${PORTAL_APP}`;
const ptB64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b instanceof ArrayBuffer ? b : b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ptBytes = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4); return Uint8Array.from(atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)); };
async function registroDelPortal() {
  let reg = await navigator.serviceWorker.getRegistration('/');
  if (!reg || reg.scope !== `${location.origin}/`) reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  if (!reg.active) {
    await new Promise((ok) => {
      const w = reg.installing || reg.waiting;
      if (!w) { ok(); return; }
      w.addEventListener('statechange', () => { if (w.state === 'activated') ok(); });
      setTimeout(ok, 8000);
    });
  }
  return reg;
}
function suscripcionPuente(p) {
  return {
    endpoint: p.endpoint,
    options: { applicationServerKey: ptBytes(p.clave).buffer },
    toJSON: () => ({ endpoint: p.endpoint, keys: { p256dh: p.p256dh, auth: p.auth } }),
    unsubscribe: async () => { prefs.del(K_PUENTE); return true; },
  };
}
async function puenteActual() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return null;
  let p = null;
  try { p = JSON.parse(prefs.get(K_PUENTE) || 'null'); } catch { p = null; }
  if (!p?.endpoint) return null;
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = reg && reg.scope === `${location.origin}/` ? await reg.pushManager.getSubscription() : null;
  return sub && sub.endpoint === p.raiz ? suscripcionPuente(p) : null;
}
async function crearPuente(applicationServerKey) {
  const claveApp = ptB64(applicationServerKey);
  const reg = await registroDelPortal();
  let clave = (await sb.rpc('portal_push_clave')).data;
  if (!clave) {
    const r = await sb.functions.invoke('notificar_portal', { body: { accion: 'init' } });
    if (r.error) throw r.error;
    clave = r.data?.publica;
  }
  if (!clave) throw new Error('No se pudo obtener la clave de notificaciones del portal. Intenta más tarde.');
  let sub = await reg.pushManager.getSubscription();
  if (sub && sub.options?.applicationServerKey && ptB64(sub.options.applicationServerKey) !== clave) { await sub.unsubscribe(); sub = null; }
  sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: ptBytes(clave) });
  const j = sub.toJSON();
  const ua = navigator.userAgent;
  const plataforma = `${/iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iOS' : /android/i.test(ua) ? 'Android' : 'Escritorio'} · portal`;
  const g = await sb.rpc('portal_push_guardar', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_plataforma: plataforma });
  if (g.error) throw g.error;
  const r = await sb.functions.invoke('notificar_portal', { body: { accion: 'puente', app: PORTAL_APP, endpoint: j.endpoint, clave_app: claveApp } });
  if (r.error || !r.data?.endpoint) throw new Error('No se pudieron activar las notificaciones en el portal. Intenta más tarde.');
  const p = { endpoint: r.data.endpoint, p256dh: r.data.p256dh, auth: r.data.auth, clave: claveApp, raiz: j.endpoint };
  prefs.set(K_PUENTE, JSON.stringify(p));
  return suscripcionPuente(p);
}
export const registroEnPortal = {
  scope: `${location.origin}${BASE}`,
  pushManager: { getSubscription: puenteActual, subscribe: (o) => crearPuente(o.applicationServerKey) },
};
// Aviso de prueba del portal en este dispositivo (sirve para todas las apps)
export async function probarEnPortal() {
  const { data, error } = await sb.functions.invoke('notificar_portal', { body: { accion: 'prueba' } });
  if (error) throw error;
  return data;
}
// Sola, la app registra su service worker; dentro del portal solo trabaja el del portal (el de la app
// que registraron versiones anteriores en /<app>/ se retira para que no intercepte los avisos).
export function registrarServiceWorker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  if (!EN_PORTAL) { navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {}); return; }
  navigator.serviceWorker.getRegistration(BASE).then((r) => { if (r && r.scope === `${location.origin}${BASE}`) r.unregister(); }).catch(() => {});
  navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
}

// ---------- Invitación a activar las notificaciones (Pet's Table 2.14.0) ----------
// Fuera del portal (que tiene su propia invitación), cada vez que la persona entra y este dispositivo no
// tiene activas las notificaciones de la app, aparece este aviso con el botón para activarlas. «Ahora no»
// solo lo cierra por esta visita. Si hay otro aviso abierto (por ejemplo, un festejo), espera a que se cierre.
// Estilos .pt-invita* en la sección 22 de la marca.
const INVITA_APP = 'Liberación de producto';
const INVITA_QUE = 'los lotes en los que te toca capturar, los que están listos para liberar y los no conformes';
let avisosInvitados = false;
const avisosEstado = () => push.estado();
const avisosActivar = () => push.activar();
const invitaPasos = (ios, android, inst) => (ios
  ? `Abre <b>Configuración › Notificaciones › ${INVITA_APP}</b> y activa <b>Permitir notificaciones</b>.`
  : android
    ? (inst
      ? `Mantén presionado el ícono de <b>${INVITA_APP}</b> › <b>Información de la app</b> › <b>Notificaciones</b> y actívalas.`
      : 'Toca el ícono junto a la dirección (arriba) › <b>Permisos</b> › <b>Notificaciones</b> › <b>Permitir</b>, y vuelve a entrar.')
    : 'Haz clic en el ícono junto a la dirección (arriba, a la izquierda) › <b>Notificaciones</b> › <b>Permitir</b>, y vuelve a cargar la página.');
export async function invitarAvisos() {
  if (EN_PORTAL || avisosInvitados) return;
  avisosInvitados = true;
  const est = await avisosEstado().catch(() => 'no-soportado');
  if (est === 'activo' || est === 'no-soportado') return;
  const root = document.getElementById('modal-root');
  for (let i = 0; i < 180 && root?.children.length; i++) await new Promise((ok) => setTimeout(ok, 1000));
  if (!root || root.children.length || (await avisosEstado().catch(() => 'activo')) === 'activo') return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /android/i.test(navigator.userAgent);
  const inst = window.matchMedia?.('(display-mode: standalone)').matches || window.matchMedia?.('(display-mode: fullscreen)').matches || navigator.standalone === true;
  const instalar = est === 'instalar', bloqueadas = est === 'bloqueado', puede = !instalar && !bloqueadas;
  const body = `<div class="pt-invita"><div class="pt-invita-petrus" aria-hidden="true"></div>
    <p class="pt-invita-lead">Recibe al momento en este dispositivo ${INVITA_QUE}, aunque la app esté cerrada.</p>
    ${instalar ? `<p class="pt-invita-pasos">En iPhone y iPad los avisos solo llegan a la app instalada: toca <b>Compartir › Agregar a inicio</b>, abre ${INVITA_APP} desde el ícono y actívalas ahí.</p>`
      : bloqueadas ? `<p class="pt-invita-pasos">Este dispositivo tiene bloqueadas las notificaciones de ${INVITA_APP}. ${invitaPasos(ios, android, inst)}</p>`
      : '<p class="pt-invita-nota">Puedes desactivarlas cuando quieras en <b>Mi perfil</b>.</p>'}</div>`;
  await openModal({
    title: instalar ? `Instala ${INVITA_APP} para recibir avisos` : bloqueadas ? 'Tus notificaciones están bloqueadas' : 'Activa tus notificaciones',
    body, size: 'sm', confirmDiscard: false, submitText: 'Activar notificaciones',
    onOpen: (ctx) => {
      const no = ctx.form?.querySelector('.modal-foot [data-close]');
      if (no && puede) no.textContent = 'Ahora no';
      ctx.form?.addEventListener('submit', () => { const b = ctx.form.querySelector('[data-submit]'); if (b) b.innerHTML = b.innerHTML.replace('Guardando…', 'Activando…'); });
    },
    onSubmit: puede ? async () => { await avisosActivar(); toast('Notificaciones activadas en este dispositivo.', 'success'); return true; } : null,
  });
}

// ---------- Botón «Regresar» (Pet's Table 09/12/2026, diseño en la sección 31 de marca.css) ----------
// Botón flotante en la misma columna .fabs, justo arriba de la casita: vuelve a la vista anterior de la app con
// history.back(); si la vista se abrió directo (enlace, aviso o recarga sin historia), lleva al Panel. Cada entrada del
// historial guarda su profundidad (ptN) en history.state, y replaceState la conserva, así que el conteo sigue bien
// aunque la app reescriba la dirección.
(function regresarFlotante() {
  if (window.__ptRegresar) return; window.__ptRegresar = true;
  const reemplazar = history.replaceState.bind(history);
  const prof = () => (history.state && typeof history.state.ptN === 'number' ? history.state.ptN : null);
  let actual = prof() ?? 0;
  history.replaceState = function (s, t, u) {
    const base = (s && typeof s === 'object') ? s : {};
    return reemplazar({ ...base, ptN: typeof base.ptN === 'number' ? base.ptN : actual }, t, u);
  };
  if (prof() === null) reemplazar({ ...(history.state || {}), ptN: actual }, '');
  const enInicio = () => { const r = location.hash.replace(/^#\/?/, '').split('?')[0]; return !r || r === 'panel'; };
  let btn = null;
  const pintar = () => {
    if (!btn) return;
    btn.hidden = !(actual > 0 || !enInicio());
    btn.setAttribute('aria-label', actual > 0 ? 'Regresar a la vista anterior' : 'Regresar al Panel');
  };
  window.addEventListener('hashchange', () => {
    const p = prof();
    if (p === null) { actual += 1; reemplazar({ ...(history.state || {}), ptN: actual }, ''); } else actual = p;
    pintar();
  });
  window.addEventListener('popstate', () => { const p = prof(); if (p !== null) { actual = p; pintar(); } });
  const montar = () => {
    const fabs = document.querySelector('.fabs');
    if (!fabs || btn) return;
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'fab fab-regresar'; btn.hidden = true;
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg><span class="fab-tip">Regresar</span>';
    btn.addEventListener('click', () => { if (actual > 0) history.back(); else navigate('#/panel'); });
    const casa = fabs.querySelector(':scope > .fab-home');
    if (casa) casa.before(btn); else fabs.appendChild(btn);
    pintar();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
})();

// ---------- Menú de accesos del botón «+» (Pet's Table 09/12/2026, como el de Trazabilidad) ----------
// montarAccesos(lista) convierte el botón .fab-cita en un menú de accesos directos. Cada acceso es
// { l: texto, ico: ícono lucide, go: '#/ruta' } o { l, ico, accion: 'data-action de la app' } (lo atiende el manejador
// de clics de la app, p. ej. abrir el formulario de nuevo registro). Con un solo acceso, el botón lo abre directo; sin
// accesos, el botón no se muestra. Trazabilidad y Descongelación tienen su propio menú con el mismo marcado.
const PT_DIAL_COLORES = ['#2563EB', '#7C3AED', '#0D9488', '#D97706', '#DB2777', '#475569'];
let ptAccesos = [];
function ptAbrirDial(abrir) {
  document.body.classList.toggle('dial-open', abrir);
  document.querySelector('.pt-dial .fab-cita')?.setAttribute('aria-expanded', String(abrir));
  document.querySelectorAll('.pt-dial .fab-dial-item').forEach((b) => { b.tabIndex = abrir ? 0 : -1; });
}
export function montarAccesos(lista) {
  const fabs = document.querySelector('.fabs');
  if (!fabs) return;
  ptAccesos = (lista || []).filter(Boolean);
  let dial = fabs.querySelector('.pt-dial');
  if (!dial) {
    const cita = fabs.querySelector(':scope > .fab-cita');
    if (!cita) return;
    dial = document.createElement('div');
    dial.className = 'fab-dial pt-dial';
    dial.innerHTML = '<div class="fab-dial-menu" id="pt-dial-menu" role="menu" aria-label="Acceso rápido"></div>';
    cita.replaceWith(dial);
    dial.appendChild(cita);
    cita.dataset.action = 'pt-dial';
    cita.setAttribute('aria-controls', 'pt-dial-menu');
    cita.setAttribute('aria-haspopup', 'menu');
    cita.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg><span class="fab-tip"></span>';
    if (!document.querySelector('.fab-velo')) {
      const velo = document.createElement('div');
      velo.className = 'fab-velo'; velo.dataset.action = 'pt-dial-cerrar'; velo.setAttribute('aria-hidden', 'true');
      fabs.before(velo);
    }
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-action="pt-dial"], [data-action="pt-dial-cerrar"], .pt-dial .fab-dial-item');
      if (!a) return;
      if (a.dataset.action === 'pt-dial') {
        if (ptAccesos.length === 1 && ptAccesos[0].go) { navigate(ptAccesos[0].go); return; }
        ptAbrirDial(!document.body.classList.contains('dial-open')); return;
      }
      ptAbrirDial(false);
      if (a.dataset.ptGo) navigate(a.dataset.ptGo);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('dial-open')) ptAbrirDial(false); });
    window.addEventListener('hashchange', () => ptAbrirDial(false));
  }
  const cita = dial.querySelector('.fab-cita');
  cita.classList.remove('hidden');
  dial.classList.toggle('hidden', !ptAccesos.length);
  const uno = ptAccesos.length === 1 ? ptAccesos[0] : null;
  // Con un solo acceso que es una acción de la app, el botón la dispara directo
  cita.dataset.action = uno?.accion || 'pt-dial';
  const tip = uno ? uno.l : 'Acceso rápido';
  cita.setAttribute('aria-label', tip); cita.querySelector('.fab-tip').textContent = tip;
  let v = 0;
  dial.querySelector('.fab-dial-menu').innerHTML = ptAccesos.length > 1 ? ptAccesos.map((x, i) => {
    const c = x.c || (x.accion ? '#F58020' : PT_DIAL_COLORES[v++ % PT_DIAL_COLORES.length]);
    const act = x.accion ? ` data-action="${esc(x.accion)}"` : ` data-pt-go="${esc(x.go)}"`;
    return `<button type="button" class="fab-dial-item" role="menuitem"${act} style="--dc:${c};--i:${ptAccesos.length - 1 - i}" tabindex="-1"><span class="fdi-l">${esc(x.l)}</span><span class="fdi-ico">${icon(x.ico || 'arrow-right')}</span></button>`;
  }).join('') : '';
  refreshIcons();
}
