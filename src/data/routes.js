export const ROUTES = {
  estrada_real: {
    id: 'estrada_real',
    dayOfWeek: 1, // Segunda
    dayLabel: 'Segunda-feira',
    name: 'Estrada Real',
    subtitle: 'Das ladeiras históricas de Minas até o mar de Paraty',
    accent: '#C85A32',
    landmarks: [
      { name: 'Diamantina', km: 0, note: 'Marco inicial no Vale do Jequitinhonha', x: 64, y: 54, lat: -18.244, lon: -43.600 },
      { name: 'Ouro Preto', km: 120, note: 'Igrejas barrocas e ladeiras de pedra', x: 63, y: 61, lat: -20.385, lon: -43.503 },
      { name: 'Tiradentes', km: 280, note: 'Maria Fumaça e gastronomia mineira', x: 61, y: 64, lat: -21.110, lon: -44.175 },
      { name: 'Petrópolis', km: 450, note: 'Cidade Imperial na Serra Fluminense', x: 65, y: 69, lat: -22.511, lon: -43.178 },
      { name: 'Paraty', km: 700, note: 'Centro histórico na Baía da Ilha Grande', x: 60, y: 72, lat: -23.218, lon: -44.713 },
    ],
  },
  rio_santos: {
    id: 'rio_santos',
    dayOfWeek: 2, // Terça
    dayLabel: 'Terça-feira',
    name: 'Rodovia Rio–Santos',
    subtitle: 'Mata Atlântica, enseadas esmeralda e praias do litoral sudeste',
    accent: '#1E4D7B',
    landmarks: [
      { name: 'Rio de Janeiro', km: 0, note: 'Aterro, Pão de Açúcar e brisa carioca', x: 66, y: 70, lat: -22.907, lon: -43.173 },
      { name: 'Angra dos Reis', km: 120, note: '365 ilhas na Costa Verde', x: 62, y: 71, lat: -23.007, lon: -44.318 },
      { name: 'Paraty', km: 280, note: 'Casario colonial e barcos na baía', x: 60, y: 72, lat: -23.218, lon: -44.713 },
      { name: 'Ubatuba', km: 450, note: 'Capital do surf no Litoral Norte paulista', x: 58, y: 74, lat: -23.434, lon: -45.084 },
      { name: 'Santos', km: 700, note: 'Maior jardim de orla do mundo', x: 55, y: 76, lat: -23.961, lon: -46.333 },
    ],
  },
  litoral_nordestino: {
    id: 'litoral_nordestino',
    dayOfWeek: 3, // Quarta
    dayLabel: 'Quarta-feira',
    name: 'Litoral Nordestino',
    subtitle: 'Coqueirais, piscinas naturais, falésias e sol o ano inteiro',
    accent: '#D95A36',
    landmarks: [
      { name: 'Salvador', km: 0, note: 'Farol da Barra e Pelourinho na Bahia', x: 76, y: 42, lat: -12.971, lon: -38.501 },
      { name: 'Maceió', km: 120, note: 'Jangadas e águas turquesa de Pajuçara', x: 82, y: 36, lat: -9.666, lon: -35.735 },
      { name: 'Recife', km: 280, note: 'Pontes, frevo e Marco Zero de Pernambuco', x: 85, y: 32, lat: -8.048, lon: -34.877 },
      { name: 'Natal', km: 450, note: 'Dunas de Genipabu e Morro do Careca', x: 84, y: 27, lat: -5.795, lon: -35.209 },
      { name: 'Fortaleza', km: 700, note: 'Praia de Iracema e vento bom no Ceará', x: 76, y: 23, lat: -3.732, lon: -38.527 },
    ],
  },
  serra_gaucha: {
    id: 'serra_gaucha',
    dayOfWeek: 4, // Quinta
    dayLabel: 'Quinta-feira',
    name: 'Serra Gaúcha & Cânions',
    subtitle: 'Araucárias, vinhedos, neblina na serra e cânions vertiginosos',
    accent: '#3D6B4F',
    landmarks: [
      { name: 'Porto Alegre', km: 0, note: 'Pôr do sol no Guaíba e chimarrão', x: 48, y: 88, lat: -30.035, lon: -51.218 },
      { name: 'Gramado', km: 120, note: 'Hortênsias, chocolate e Lago Negro', x: 50, y: 85, lat: -29.375, lon: -50.876 },
      { name: 'Bento Gonçalves', km: 280, note: 'Vale dos Vinhedos e Maria Fumaça', x: 47, y: 84, lat: -29.170, lon: -51.519 },
      { name: 'Cambará do Sul', km: 450, note: 'Cânion Itaimbezinho e campos de cima', x: 53, y: 83, lat: -29.048, lon: -50.144 },
      { name: 'Urubici', km: 700, note: 'Serra do Rio do Rastro em Santa Catarina', x: 55, y: 80, lat: -28.015, lon: -49.592 },
    ],
  },
  pantanal: {
    id: 'pantanal',
    dayOfWeek: 5, // Sexta
    dayLabel: 'Sexta-feira',
    name: 'Rota do Pantanal & Bonito',
    subtitle: 'Estrada Parque, rios cristalinos, tuiuiús e o reino da onça-pintada',
    accent: '#B8821B',
    landmarks: [
      { name: 'Campo Grande', km: 0, note: 'Cidade Morena e portal do Pantanal', x: 42, y: 63, lat: -20.469, lon: -54.620 },
      { name: 'Aquidauana', km: 120, note: 'Portal sul das fazendas pantaneiras', x: 38, y: 62, lat: -20.471, lon: -55.787 },
      { name: 'Miranda', km: 280, note: 'Safári fotográfico e avistamento de araras', x: 35, y: 61, lat: -20.241, lon: -56.378 },
      { name: 'Bonito', km: 450, note: 'Flutuação em águas azuis e Gruta do Lago Azul', x: 34, y: 65, lat: -21.126, lon: -56.484 },
      { name: 'Corumbá', km: 700, note: 'Capital do Pantanal às margens do Rio Paraguai', x: 30, y: 59, lat: -19.009, lon: -57.651 },
    ],
  },
  amazonia: {
    id: 'amazonia',
    dayOfWeek: 6, // Sábado
    dayLabel: 'Sábado',
    name: 'Rota da Amazônia',
    subtitle: 'Do Mercado Ver-o-Peso ao encontro das águas no coração da floresta',
    accent: '#2D7A5E',
    landmarks: [
      { name: 'Belém', km: 0, note: 'Ver-o-Peso, açaí fresco e mangueiras', x: 56, y: 18, lat: -1.456, lon: -48.504 },
      { name: 'Ilha de Marajó', km: 120, note: 'Búfalos, cerâmica marajoara e praias de rio', x: 53, y: 15, lat: -0.980, lon: -49.580 },
      { name: 'Santarém', km: 280, note: 'Encontro do Tapajós com o Rio Amazonas', x: 42, y: 20, lat: -2.443, lon: -54.708 },
      { name: 'Alter do Chão', km: 450, note: 'O Caribe Amazônico de areia branca', x: 40, y: 21, lat: -2.503, lon: -54.955 },
      { name: 'Manaus', km: 700, note: 'Teatro Amazonas e Encontro das Águas', x: 28, y: 22, lat: -3.119, lon: -60.022 },
    ],
  },
  chapada_diamantina: {
    id: 'chapada_diamantina',
    dayOfWeek: 0, // Domingo
    dayLabel: 'Domingo',
    name: 'Sertão & Chapada Diamantina',
    subtitle: 'Cachoeiras imensas, cânions do São Francisco e cidades históricas',
    accent: '#1B6B7A',
    landmarks: [
      { name: 'Lençóis', km: 0, note: 'Casario colorido na porta da Chapada', x: 69, y: 42, lat: -12.563, lon: -41.390 },
      { name: 'Vale do Capão', km: 120, note: 'Cachoeira da Fumaça e Morro do Pai Inácio', x: 67, y: 41, lat: -12.617, lon: -41.488 },
      { name: 'Mucugê', km: 280, note: 'Serra do Sincorá e Poço Encantado', x: 68, y: 45, lat: -13.005, lon: -41.371 },
      { name: 'Piranhas', km: 450, note: 'Cânions de Xingó no Velho Chico', x: 78, y: 36, lat: -9.624, lon: -37.757 },
      { name: 'Olinda', km: 700, note: 'Ladeiras históricas e vista para o mar', x: 85, y: 31, lat: -8.008, lon: -34.855 },
    ],
  },
  praias: {
    id: 'praias',
    dayOfWeek: -1,
    dayLabel: 'Especial Praias',
    name: 'Rota das Praias do Brasil',
    subtitle: 'De Floripa e Copacabana às piscinas naturais de Maragogi e Noronha',
    accent: '#0B727A',
    landmarks: [
      { name: 'Florianópolis', km: 0, note: 'Ilha da Magia, Joaquina e Lagoa da Conceição', x: 56, y: 80, lat: -27.595, lon: -48.548 },
      { name: 'Rio de Janeiro', km: 120, note: 'Copacabana, Ipanema e Arpoador', x: 66, y: 70, lat: -22.984, lon: -43.204 },
      { name: 'Porto Seguro', km: 280, note: 'Trancoso, Arraial d’Ajuda e falésias baianas', x: 74, y: 50, lat: -16.450, lon: -39.064 },
      { name: 'Maragogi', km: 450, note: 'Galés de coral no Caribe Brasileiro', x: 84, y: 34, lat: -9.012, lon: -35.223 },
      { name: 'Fernando de Noronha', km: 700, note: 'Baía do Sancho e Morro Dois Irmãos', x: 92, y: 24, lat: -3.854, lon: -32.423 },
    ],
  },
  brasil_mundo: {
    id: 'brasil_mundo',
    dayOfWeek: -1,
    dayLabel: 'Voltinha Pelo Mundo',
    name: 'Brasil pelo Mundo',
    subtitle: 'Um voo de Guarulhos cruzando fronteiras por onde a cultura brasileira brilha',
    accent: '#8E4A85',
    isAbroad: true,
    landmarks: [
      { name: 'São Paulo', km: 0, note: 'Decolagem de Guarulhos rumo ao mundo', x: 22, y: 66, lat: -23.435, lon: -46.473 },
      { name: 'Buenos Aires', km: 120, note: 'Vizinhos do Cone Sul, tango e futebol', x: 34, y: 76, lat: -34.603, lon: -58.381 },
      { name: 'Lisboa', km: 280, note: 'Ponte atlântica da língua portuguesa', x: 52, y: 38, lat: 38.722, lon: -9.139 },
      { name: 'Nova York', km: 450, note: 'Little Brazil na Rua 46 em Manhattan', x: 36, y: 32, lat: 40.713, lon: -74.006 },
      { name: 'Tóquio', km: 700, note: 'Laços históricos entre Brasil e Japão', x: 84, y: 40, lat: 35.676, lon: 139.650 },
    ],
  },
};

export const ROUTE_LIST = Object.values(ROUTES);

export function getRouteById(routeId) {
  return ROUTES[routeId] || ROUTES.estrada_real;
}
