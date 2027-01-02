(() => {
  'use strict';
  // Compra de Veyra Premium por la web. La misma llave pública del proyecto de la app: aquí no hay credenciales
  // con privilegios. El precio, el pedido y el resultado del pago los decide el servidor; el pago ocurre en Wompi.
  const BASE = 'https://ogdncxrhdnnpphvuhvpf.supabase.co';
  const KEY = 'sb_publishable_sMiuK0h-FlN0LKyiEmgRWQ_oY9MTGvL';
  const CHECKOUT = 'https://checkout.wompi.co/p/?';
  const POLL_MS = 5000;
  const POLL_MAX = 12;
  const $ = id => document.getElementById(id);
  const loginForm = $('login-form');
  const primary = $('primary');
  const secondary = $('secondary');
  let token = '';        // la sesión vive solo en la memoria de esta página
  let email = '';
  let offer = null;      // { amount (centavos), months }, o null
  let access = null;     // el Premium de la cuenta: { active, canBuy, source, expires, renewFrom, expired }
  let mode = '';
  let busy = false;
  let polls = 0;
  let pollTimer = 0;

  // Al volver de Wompi la dirección trae la referencia del pedido y la transacción. Se leen y se quitan de la vista.
  const back = (() => {
    const href = location.href;
    const ref = /[?&#]ref=(vp-[0-9a-f]{32})(?![0-9a-f])/.exec(href);
    const id = /[?&]id=([A-Za-z0-9_-]{6,80})(?![A-Za-z0-9_-])/.exec(href);
    const result = { reference: ref ? ref[1] : '', id: id ? id[1] : '', present: Boolean(location.search || location.hash) };
    history.replaceState(null, '', location.pathname);
    return result;
  })();

  // Pago anual: cada pago aprobado da los meses de la oferta (12). No se cobra solo: se vuelve a pagar, y desde un mes
  // antes de vencer se puede renovar sin perder días (los meses nuevos empiezan cuando vencen los que tiene).
  const PAGO = 'El pago se hace en Wompi, con tarjeta débito o crédito, PSE o Nequi. Veyra no ve ni guarda los datos de tu tarjeta.';
  const months = () => (offer && offer.months) || 12;
  // Los cinco módulos en la web. Esa página pide la cuenta otra vez: aquí no se guarda la sesión.
  const MODULOS_WEB = 'modules/a320-procedures/';
  const OTRA_VEZ = 'Al entrar en la web te pedirá de nuevo tu correo y tu contraseña.';
  const SCREENS = {
    login: { title: 'A320 Procedures & Operations', accent: '& Operations', intro: 'Un pago al año abre los cinco módulos Premium del A320, en la web y en la app Veyra, con tu cuenta.', offer: true, includes: true, form: true,
      help: PAGO + ' ¿No tienes cuenta? Créala gratis en la app Veyra. Si entras a la app con Apple o Google, crea una contraseña con «¿Olvidaste tu contraseña?».' },
    offer: { title: 'Activa Premium en tu cuenta', accent: 'en tu cuenta', intro: () => `Cuando el pago se apruebe, esta cuenta queda con Premium en la web y en la app Veyra durante ${months()} meses.`, account: true, offer: true, includes: true,
      primary: 'Pagar con Wompi', secondary: 'Usar otra cuenta',
      help: PAGO + ' No se cobra solo: un mes antes de que venza, aquí mismo puedes renovarlo sin perder días. Las cuentas de instructor y de empresa ya abren estos módulos sin pagar.' },
    renew: { title: 'Renueva tu Premium', accent: 'tu Premium', account: true, offer: true, includes: true, primary: 'Renovar con Wompi', secondary: 'Usar otra cuenta',
      intro: () => access && access.active
        ? `Tu Premium vence el ${day(access.expires)}. Si renuevas ahora, los ${months()} meses nuevos empiezan ese día: no pierdes ningún día.`
        : `Tu Premium venció el ${day(access && access.expired)}. Cuando el pago se apruebe, vuelves a tener Premium durante ${months()} meses desde hoy.`,
      help: PAGO + ' No se cobra solo: cada renovación la haces tú.' },
    premium: { title: 'Tu cuenta ya tiene Premium', accent: 'Premium', intro: 'Los cinco módulos del A320 ya están abiertos con esta cuenta, aquí en la web y en la app Veyra.', account: true, includes: true,
      primary: 'Entrar en la web', secondary: 'Usar otra cuenta', help: () => OTRA_VEZ + ' ' + premiumNote() },
    progress: { title: 'Tienes un pago en proceso', intro: 'Empezaste un pago hace poco y el banco todavía no lo confirma. Si lo terminaste, espera la confirmación antes de pagar otra vez.', account: true,
      primary: 'Revisar de nuevo', secondary: 'Pagar de todas formas', help: 'Cuando el pago se apruebe, tu cuenta queda con Premium sin que hagas nada más.' },
    unavailable: { title: 'Todavía no está disponible', intro: 'La compra de Premium por la web aún no está activa. Vuelve a intentarlo más adelante.', includes: true, help: '' },
    checking: { title: 'Confirmando tu pago…', intro: 'Estamos consultando el resultado con Wompi. No cierres esta página.', help: '' },
    approved: { title: 'Pago aprobado', accent: 'aprobado', intro: () => `Se sumaron ${months()} meses de Premium a tu cuenta. Los cinco módulos del A320 ya están abiertos, aquí en la web y en la app Veyra, con la misma cuenta.`, includes: true,
      primary: 'Entrar en la web', help: OTRA_VEZ + ' Wompi envía el comprobante al correo que escribiste al pagar.' },
    pending: { title: 'Tu pago está en proceso', intro: 'El banco todavía no confirma el pago. Esta página lo revisa sola durante un minuto.',
      primary: 'Revisar ahora', help: 'Puedes cerrar esta página: cuando el pago se apruebe, tu cuenta queda con Premium sin que hagas nada más.' },
    declined: { title: 'El pago no se aprobó', intro: 'Tu banco o el medio de pago no aprobó la transacción. Puedes intentarlo de nuevo, con el mismo medio o con otro.', primary: 'Intentar de nuevo', help: '' },
    voided: { title: 'El pago fue anulado', intro: 'Este pago se anuló y no sumó meses de Premium a la cuenta. Si quieres, puedes pagar de nuevo.', primary: 'Volver a empezar', help: '' },
    unconfirmed: { title: 'No pudimos confirmar tu pago desde aquí', intro: 'Si el pago fue aprobado, tu cuenta queda con Premium en unos minutos. Entra con tu cuenta para comprobarlo.', primary: 'Entrar con mi cuenta', help: '' }
  };

  // Fechas como «30 de noviembre de 2027», en la hora de Colombia.
  function day(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota' }).format(date);
    } catch {
      return date.toISOString().slice(0, 10);
    }
  }
  const when = value => {
    if (typeof value !== 'string') return null;
    const time = Date.parse(value);
    return Number.isFinite(time) ? new Date(time) : null;
  };
  // Hasta cuándo tiene Premium la cuenta y cuándo podrá renovarlo.
  function premiumNote() {
    if (!access || !access.active) return 'No tienes que pagar de nuevo.';
    if (!access.expires) return 'Tu Premium no tiene fecha de vencimiento. No tienes que pagar.';
    if (access.source === 'web' && access.renewFrom) {
      return `Tu Premium va hasta el ${day(access.expires)}. Desde el ${day(access.renewFrom)} puedes renovarlo aquí, sin perder días.`;
    }
    return `Tu Premium va hasta el ${day(access.expires)}.`;
  }

  // El recuadro de la derecha (o de abajo, en pantallas angostas) solo se ve si tiene algo que mostrar.
  function refreshPanel() {
    $('panel').hidden = [$('status'), loginForm, primary, secondary, $('help')].every(item => item.hidden);
  }
  function status(message, error = false) {
    $('status').textContent = message;
    $('status').dataset.error = String(error);
    $('status').hidden = !message;
    refreshPanel();
  }
  function money(cents) {
    const pesos = cents / 100;
    const digits = Number.isInteger(pesos) ? 0 : 2;
    try {
      return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(pesos) + ' COP';
    } catch {
      return '$ ' + pesos.toFixed(digits) + ' COP';
    }
  }
  function show(name, focus = true) {
    const screen = SCREENS[name];
    mode = name;
    // El título va en dos tonos: la última parte (accent), en dorado y cursiva. El texto completo no cambia.
    const accent = screen.accent && screen.title.endsWith(screen.accent) ? screen.accent : '';
    $('title').textContent = accent ? screen.title.slice(0, -accent.length).trimEnd() : screen.title;
    $('accent').textContent = accent ? ' ' + accent : '';
    $('accent').hidden = !accent;
    const text = value => typeof value === 'function' ? value() : (value || '');
    $('intro').textContent = text(screen.intro);
    $('account').textContent = screen.account && email ? 'Cuenta: ' + email : '';
    $('account').hidden = !(screen.account && email);
    $('price').textContent = offer ? money(offer.amount) : '';
    $('period').textContent = months() === 12 ? 'Pago anual · 12 meses' : `Pago por ${months()} meses`;
    $('offer').hidden = !(screen.offer && offer);
    $('includes').hidden = !screen.includes;
    // «Abrir en la web» sale en las tarjetas solo cuando la cuenta ya tiene Premium.
    for (const item of document.querySelectorAll('.m-go')) item.hidden = !(name === 'premium' || name === 'approved');
    loginForm.hidden = !screen.form;
    primary.textContent = screen.primary || '';
    primary.hidden = !screen.primary;
    secondary.textContent = screen.secondary || '';
    secondary.hidden = !screen.secondary;
    const help = text(screen.help);
    $('help').textContent = help;
    $('help').hidden = !help;
    refreshPanel();
    if (focus) $('heading').focus();
  }
  // Mientras hay una consulta en curso los botones quedan quietos; al terminar vuelven al texto de la pantalla.
  function working(on, button, label) {
    busy = on;
    for (const item of [primary, secondary, $('login-button')]) item.disabled = on;
    if (on) {
      if (button && label) button.textContent = label;
      return;
    }
    $('login-button').textContent = 'Continuar';
    primary.textContent = SCREENS[mode].primary || '';
    secondary.textContent = SCREENS[mode].secondary || '';
  }
  async function api(path, { body, auth = '' } = {}) {
    const headers = { apikey: KEY, 'Content-Type': 'application/json' };
    if (auth) headers.Authorization = `Bearer ${auth}`;
    const response = await fetch(BASE + path, {
      method: 'POST', headers, body: JSON.stringify(body === undefined ? {} : body),
      credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(20000)
    });
    const data = await response.json().catch(() => null);
    return { ok: response.ok, status: response.status, data };
  }
  const word = (data, field) => data !== null && typeof data === 'object' && typeof data[field] === 'string' ? data[field] : '';

  // El precio vigente. Es público: se muestra antes de entrar. Devuelve 'ok', 'none' (no hay venta) o 'failed'.
  async function loadOffer() {
    try {
      const result = await api('/rest/v1/rpc/veyra_premium_offer_current');
      if (!result.ok) return 'failed';
      const data = result.data;
      if (data === null) { offer = null; return 'none'; }
      if (typeof data !== 'object' || !Number.isSafeInteger(data.amount_in_cents) || data.amount_in_cents <= 0 || data.currency !== 'COP') { offer = null; return 'failed'; }
      const period = Number.isSafeInteger(data.period_months) && data.period_months >= 1 && data.period_months <= 36 ? data.period_months : 12;
      offer = { amount: data.amount_in_cents, months: period };
      return 'ok';
    } catch {
      return 'failed';
    }
  }
  function expired() {
    token = '';
    show('login');
    status('Tu sesión venció. Entra de nuevo con tu cuenta.', true);
  }
  function restart() {
    stopPolling();
    back.reference = '';
    back.id = '';
    status('');
    show('login');
    $('email').focus();
    if (!offer) void loadOffer().then(loaded => { if (loaded === 'ok' && mode === 'login') show('login', false); });
  }
  function signOut() {
    const old = token;
    token = '';
    email = '';
    loginForm.reset();
    revealPassword(false);
    status('');
    show('login');
    $('email').focus();
    // Solo cierra la sesión de esta página; no saca la cuenta de la app ni de otros dispositivos.
    if (old) void api('/auth/v1/logout?scope=local', { auth: old }).catch(() => {});
  }

  // El Premium de la cuenta, según el servidor: si lo tiene, hasta cuándo y si ya puede pagar (comprar o renovar).
  // Devuelve 'ok' o 'expired' (la sesión venció). Si la respuesta no se entiende, lanza un error.
  async function loadAccess() {
    const result = await api('/rest/v1/rpc/veyra_premium_my_access', { auth: token });
    if (result.status === 401 || result.status === 403) return 'expired';
    const data = result.data;
    if (!result.ok || data === null || typeof data !== 'object' || typeof data.active !== 'boolean' || typeof data.can_buy !== 'boolean') throw new Error('access');
    access = {
      active: data.active, canBuy: data.can_buy, source: word(data, 'source'),
      expires: when(data.expires_at), renewFrom: when(data.renew_from), expired: when(data.expired_at)
    };
    return 'ok';
  }
  // Con la sesión abierta: ¿ya tiene Premium?, ¿puede renovar?, ¿hay venta?
  async function afterLogin() {
    if (await loadAccess() === 'expired') { expired(); return; }
    if (!access.canBuy) { show('premium'); return; }
    const loaded = offer ? 'ok' : await loadOffer();
    if (loaded === 'failed') throw new Error('offer');
    if (loaded !== 'ok') { show('unavailable'); return; }
    show(access.active || access.expired ? 'renew' : 'offer');
  }
  // El servidor dijo que la cuenta ya tiene Premium: se muestra con su fecha.
  async function showPremium() {
    try {
      if (await loadAccess() === 'expired') { expired(); return; }
    } catch {
      access = null;
    }
    show('premium');
  }
  // Ver lo que se escribe en la contraseña. Al entrar o al cambiar de cuenta vuelve a quedar oculta.
  function revealPassword(on) {
    $('show-password').checked = on;
    $('password').type = on ? 'text' : 'password';
  }
  $('show-password').addEventListener('change', event => revealPassword(event.target.checked));
  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !loginForm.reportValidity()) return;
    working(true, $('login-button'), 'Entrando…');
    status('');
    try {
      const result = await api('/auth/v1/token?grant_type=password', { body: { email: $('email').value.trim(), password: $('password').value } });
      if (!result.ok) {
        const code = word(result.data, 'error_code') || word(result.data, 'code');
        if (result.status === 429) status('Demasiados intentos. Espera un minuto y vuelve a intentarlo.', true);
        else if (code === 'email_not_confirmed') status('Confirma tu correo con el enlace que recibiste al crear la cuenta y vuelve a intentarlo.', true);
        else if (result.status === 400 || result.status === 401) status('El correo o la contraseña no coinciden.', true);
        else status('No pudimos iniciar la sesión. Vuelve a intentarlo en un momento.', true);
        return;
      }
      token = word(result.data, 'access_token');
      email = word(result.data !== null && typeof result.data === 'object' ? result.data.user : null, 'email').slice(0, 254);
      $('password').value = '';
      revealPassword(false);
      if (!token) { status('No pudimos iniciar la sesión. Vuelve a intentarlo en un momento.', true); return; }
      await afterLogin();
    } catch {
      token = '';
      status('No pudimos conectar. Comprueba tu conexión y vuelve a intentarlo.', true);
    } finally {
      working(false);
    }
  });

  // Abre el pedido y manda a pagar. «insist» es para cuando ya se avisó que hay un pago en proceso.
  async function pay(insist) {
    if (busy) return;
    if (!token) { expired(); return; }
    working(true, insist ? secondary : primary, 'Abriendo el pago…');
    status('');
    let leaving = false;
    try {
      const result = await api('/functions/v1/premium-checkout', { body: insist ? { confirm: true } : {}, auth: token });
      const state = word(result.data, 'status');
      const url = word(result.data, 'url');
      if (state === 'created' && url.startsWith(CHECKOUT)) { leaving = true; token = ''; location.assign(url); return; }
      if (state === 'already_premium') await showPremium();
      else if (state === 'payment_in_progress') show('progress');
      else if (state === 'offer_unavailable' || state === 'not_configured') show('unavailable');
      else if (state === 'too_many') status('Abriste varios pagos en la última hora. Espera un rato y vuelve a intentarlo.', true);
      else if (result.status === 401 || result.status === 403) expired();
      else status('No pudimos abrir el pago. Vuelve a intentarlo en un momento.', true);
    } catch {
      status('No pudimos conectar. Comprueba tu conexión y vuelve a intentarlo.', true);
    } finally {
      if (!leaving) working(false);
    }
  }
  // Desde «tienes un pago en proceso»: ¿ya quedó aprobado?
  async function recheck() {
    if (busy) return;
    if (!token) { expired(); return; }
    working(true, primary, 'Revisando…');
    status('');
    try {
      // Aprobado = ya tiene Premium y no le toca pagar (en una renovación, el vencimiento se corrió un año).
      if (await loadAccess() === 'expired') expired();
      else if (access.active && !access.canBuy) show('premium');
      else status('El pago todavía no aparece aprobado.');
    } catch (error) {
      if (error instanceof Error && error.message === 'access') status('No pudimos revisar. Vuelve a intentarlo en un momento.', true);
      else status('No pudimos conectar. Comprueba tu conexión y vuelve a intentarlo.', true);
    } finally {
      working(false);
    }
  }

  // Al volver de pagar: en qué quedó el pedido. No necesita sesión.
  function stopPolling() { clearTimeout(pollTimer); pollTimer = 0; }
  async function verify(manual) {
    if (busy || !back.reference) return;
    stopPolling();
    if (manual) polls = 0;
    working(true, manual ? primary : null, 'Revisando…');
    if (manual) status('');
    let state = '';
    let failed = false;
    try {
      const result = await api('/functions/v1/premium-verify', { body: back.id ? { reference: back.reference, id: back.id } : { reference: back.reference } });
      state = word(result.data, 'status');
      failed = !result.ok && state !== 'invalid';
    } catch {
      failed = true;
    }
    working(false);
    if (failed) {
      if (mode === 'pending') status('No pudimos revisar. Comprueba tu conexión y vuelve a intentarlo.', true);
      else show('unconfirmed');
      return;
    }
    if (state === 'approved') { status(''); show('approved'); return; }
    if (state === 'pending' || state === 'created') {
      const first = mode !== 'pending';
      if (first) show('pending'); else if (manual) status('El banco todavía no confirma el pago.');
      polls += 1;
      if (polls < POLL_MAX) pollTimer = setTimeout(() => { void verify(false); }, POLL_MS);
      return;
    }
    status('');
    if (state === 'declined' || state === 'error') show('declined');
    else if (state === 'voided') show('voided');
    else show('unconfirmed');
  }

  primary.addEventListener('click', () => {
    if (mode === 'offer' || mode === 'renew') void pay(false);
    else if (mode === 'progress') void recheck();
    else if (mode === 'pending') void verify(true);
    else if (mode === 'premium' || mode === 'approved') { if (!busy) location.assign(MODULOS_WEB); }
    else if (mode === 'declined' || mode === 'voided' || mode === 'unconfirmed') restart();
  });
  secondary.addEventListener('click', () => {
    if (busy) return;
    if (mode === 'offer' || mode === 'renew' || mode === 'premium') signOut();
    else if (mode === 'progress') void pay(true);
  });

  async function initialize() {
    if (back.reference) {
      show('checking', false);
      void loadOffer();
      await verify(false);
      return;
    }
    if (back.id) { show('unconfirmed', false); void loadOffer(); return; }
    const loaded = await loadOffer();
    if (loaded === 'none') { show('unavailable', false); return; }
    show('login', false);
    if (loaded === 'failed') status('No pudimos cargar el precio. Comprueba tu conexión y recarga la página.', true);
  }
  window.addEventListener('pagehide', () => {
    token = '';
    stopPolling();
    $('password').value = '';
  });
  window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
  // Sin localStorage, sessionStorage, analítica ni registro de la sesión.
  void initialize();
})();
