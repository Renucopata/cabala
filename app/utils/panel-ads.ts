import type { Ad, AdPlacement } from '#shared/types/ads'

export const PLACEMENTS: { id: AdPlacement; name: string; hint: string }[] = [
  { id: 'album-board', name: 'Tablero LED del álbum', hint: 'Entre la página y las figuritas. Rota con los demás patrocinadores.' },
  { id: 'album-sticker', name: 'Entrada dorada', hint: 'La figurita especial. Solo un anuncio por edición puede tenerla.' },
  { id: 'article-inline', name: 'Dentro de los artículos', hint: 'Entre párrafos, nunca antes del tercero. Máximo dos por artículo.' },
  { id: 'article-board', name: 'Tablero al final del artículo', hint: 'Antes de la recomendación del siguiente artículo.' },
]

export const TEMPLATES: { id: Ad['template']; name: string; hint: string }[] = [
  { id: 'penalty', name: 'Penales', hint: 'Patea tres penales; al final aparece una tarjeta con tu marca.' },
  { id: 'scratch', name: 'Hielo', hint: 'Frota el hielo para descubrir el producto.' },
  { id: 'colors', name: 'Colores', hint: 'Elige un color y el producto cambia.' },
]

/** What each template needs, filled in so a new ad can be previewed right away. */
export function templateDefaults(template: Ad['template']) {
  if (template === 'penalty') return { penalty: { win: 'Tu mejor jugada: conócenos', lose: 'El arquero ganó esta. Tu mejor jugada: conócenos', cardText: 'Tu marca aquí' } }
  if (template === 'scratch') return { scratch: { hint: 'Frota aquí', reveal: 'Tu mensaje aquí' } }
  return { colors: { hint: 'Elige un color', swatches: [{ name: 'Rojo', value: '#e3262e' }, { name: 'Verde', value: '#0a8f4f' }, { name: 'Blanco', value: '#ffffff' }] } }
}

/** Problems that would stop the real CMS from publishing the ad. */
export function adProblems(ad: Ad): string[] {
  const out: string[] = []
  if (!ad.sponsor.name.trim()) out.push('Falta el nombre del patrocinador.')
  if (!ad.title.trim()) out.push('Falta el título.')
  if (ad.title.length > 40) out.push('El título es largo: se corta en pantallas chicas.')
  if (ad.board.length > 60) out.push('El texto del tablero pasa de 60 caracteres.')
  if (!ad.placements.length) out.push('Elige al menos un lugar donde aparece.')
  if (ad.cta.url && !/^https:\/\/[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/.test(ad.cta.url)) out.push('El enlace debe empezar con https:// y ser una dirección completa.')
  return out
}
