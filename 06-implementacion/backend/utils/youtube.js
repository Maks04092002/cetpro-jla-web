'use strict';

// Canal público del CETPRO; se puede cambiar mediante YOUTUBE_CHANNEL_ID.
const CANAL_PREDETERMINADO = 'UCECSHifrlczh9HVelccs7hQ';
const INTERVALO = 60 * 60 * 1000;
const reintento = 60 * 1000;
const cache = new Map();

function decodificar(texto) {
  const entidades = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  return texto.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (original, clave) => {
    if (clave[0] !== '#') return entidades[clave.toLowerCase()] || original;
    const valor = clave[1].toLowerCase() === 'x' ? parseInt(clave.slice(2), 16) : parseInt(clave.slice(1), 10);
    return Number.isInteger(valor) && valor > 0 && valor <= 0x10ffff && !(valor >= 0xd800 && valor <= 0xdfff)
      ? String.fromCodePoint(valor) : original;
  });
}

// El feed Atom de YouTube contiene metadatos como texto, sin interpretar HTML.
function extraerVideo(xml) {
  const entrada = xml.match(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/i)?.[1];
  if (!entrada) return null;
  const campo = nombre => entrada.match(new RegExp(`<${nombre}\\b[^>]*>([\\s\\S]*?)<\\/${nombre}>`, 'i'))?.[1]?.trim() || '';
  const id = campo('yt:videoId');
  const titulo = decodificar(campo('title').replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/, '$1'));
  const fecha = campo('published');
  if (!/^[A-Za-z0-9_-]{11}$/.test(id) || !titulo || !/^\d{4}-\d{2}-\d{2}T/.test(fecha) || Number.isNaN(Date.parse(fecha))) return null;
  return { id, titulo, fecha, url: `https://www.youtube.com/watch?v=${id}`, miniatura: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
}

async function ultimoVideo(canal = CANAL_PREDETERMINADO, obtener = fetch, ahora = Date.now()) {
  if (!/^UC[A-Za-z0-9_-]{22}$/.test(canal)) throw new Error('ID de canal no válido');
  const anterior = cache.get(canal);
  if (anterior && ahora < anterior.expira) return anterior.promesa;
  const promesa = (async () => {
    try {
      const respuesta = await obtener(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(canal)}`, { signal: AbortSignal.timeout(8000), redirect: 'error' });
      if (!respuesta.ok || Number(respuesta.headers.get('content-length')) > 1_000_000) throw new Error('Feed no disponible');
      const xml = await respuesta.text();
      if (Buffer.byteLength(xml) > 1_000_000) throw new Error('Feed demasiado grande');
      const video = extraerVideo(xml);
      cache.set(canal, { expira: Date.now() + INTERVALO, promesa: Promise.resolve(video) });
      return video;
    } catch (error) {
      if (anterior?.valor) {
        cache.set(canal, { expira: Date.now() + reintento, promesa: Promise.resolve(anterior.valor), valor: anterior.valor });
        return anterior.valor;
      }
      cache.delete(canal);
      throw error;
    }
  })();
  cache.set(canal, { expira: ahora + INTERVALO, promesa, valor: anterior?.valor });
  promesa.then(video => { const actual = cache.get(canal); if (actual && video) actual.valor = video; }, () => {});
  return promesa;
}

module.exports = { CANAL_PREDETERMINADO, extraerVideo, ultimoVideo };
