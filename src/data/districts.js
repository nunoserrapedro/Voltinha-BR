// Official 27 Federative Units of Brazil (26 states + Distrito Federal) + Brazilians Abroad
export const MACRO_REGIONS = [
  { id: 'norte', name: 'Norte', emoji: '🌿', color: '#1F7A53' },
  { id: 'nordeste', name: 'Nordeste', emoji: '☀️', color: '#D95A36' },
  { id: 'centro_oeste', name: 'Centro-Oeste', emoji: '🐆', color: '#C58A17' },
  { id: 'sudeste', name: 'Sudeste', emoji: '🏙️', color: '#0F5E63' },
  { id: 'sul', name: 'Sul', emoji: '⛰️', color: '#257582' },
  { id: 'exterior', name: 'Exterior', emoji: '🌍', color: '#7A4E91' },
];

export const DISTRICTS = [
  // Norte (7)
  { id: 'ac', uf: 'AC', name: 'Acre', region: 'norte' },
  { id: 'ap', uf: 'AP', name: 'Amapá', region: 'norte' },
  { id: 'am', uf: 'AM', name: 'Amazonas', region: 'norte' },
  { id: 'pa', uf: 'PA', name: 'Pará', region: 'norte' },
  { id: 'ro', uf: 'RO', name: 'Rondônia', region: 'norte' },
  { id: 'rr', uf: 'RR', name: 'Roraima', region: 'norte' },
  { id: 'to', uf: 'TO', name: 'Tocantins', region: 'norte' },
  // Nordeste (9)
  { id: 'al', uf: 'AL', name: 'Alagoas', region: 'nordeste' },
  { id: 'ba', uf: 'BA', name: 'Bahia', region: 'nordeste' },
  { id: 'ce', uf: 'CE', name: 'Ceará', region: 'nordeste' },
  { id: 'ma', uf: 'MA', name: 'Maranhão', region: 'nordeste' },
  { id: 'pb', uf: 'PB', name: 'Paraíba', region: 'nordeste' },
  { id: 'pe', uf: 'PE', name: 'Pernambuco', region: 'nordeste' },
  { id: 'pi', uf: 'PI', name: 'Piauí', region: 'nordeste' },
  { id: 'rn', uf: 'RN', name: 'Rio Grande do Norte', region: 'nordeste' },
  { id: 'se', uf: 'SE', name: 'Sergipe', region: 'nordeste' },
  // Centro-Oeste (4)
  { id: 'df', uf: 'DF', name: 'Distrito Federal', region: 'centro_oeste' },
  { id: 'go', uf: 'GO', name: 'Goiás', region: 'centro_oeste' },
  { id: 'mt', uf: 'MT', name: 'Mato Grosso', region: 'centro_oeste' },
  { id: 'ms', uf: 'MS', name: 'Mato Grosso do Sul', region: 'centro_oeste' },
  // Sudeste (4)
  { id: 'es', uf: 'ES', name: 'Espírito Santo', region: 'sudeste' },
  { id: 'mg', uf: 'MG', name: 'Minas Gerais', region: 'sudeste' },
  { id: 'rj', uf: 'RJ', name: 'Rio de Janeiro', region: 'sudeste' },
  { id: 'sp', uf: 'SP', name: 'São Paulo', region: 'sudeste' },
  // Sul (3)
  { id: 'pr', uf: 'PR', name: 'Paraná', region: 'sul' },
  { id: 'rs', uf: 'RS', name: 'Rio Grande do Sul', region: 'sul' },
  { id: 'sc', uf: 'SC', name: 'Santa Catarina', region: 'sul' },
  // Exterior
  { id: 'exterior', uf: 'EX', name: 'Brasileiros no Exterior', region: 'exterior' },
];

export const DISTRICT_BY_ID = Object.fromEntries(DISTRICTS.map((d) => [d.id, d]));
export const MACRO_REGION_BY_ID = Object.fromEntries(MACRO_REGIONS.map((r) => [r.id, r]));

export function isValidDistrictId(id) {
  return Boolean(id && DISTRICT_BY_ID[id]);
}
