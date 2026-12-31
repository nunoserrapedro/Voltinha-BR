import { normalizePt } from './matcher.js';

export const DEFAULT_COOLDOWN_DAYS = 60;
export const PROMPT_REUSE_COOLDOWN_DAYS = 180;
export const SUPER_FAMILY_COOLDOWN_DAYS = 30;
export const FUZZY_SIMILARITY_COOLDOWN_DAYS = 120;

export const TOPIC_TAGS = [
  // Vida Brasileira
  { id: 'vida:doces', category: 'Vida Brasileira', label: 'Doces & Sobremesas BR' },
  { id: 'vida:salgados', category: 'Vida Brasileira', label: 'Salgados de Padaria & Festa' },
  { id: 'vida:marcas-br', category: 'Vida Brasileira', label: 'Marcas Brasileiras' },
  { id: 'vida:bebidas-br', category: 'Vida Brasileira', label: 'Bebidas, Cervejas & Refrigerantes' },
  { id: 'vida:tv-programas', category: 'Vida Brasileira', label: 'Programas de TV BR' },
  { id: 'vida:supermercados-lojas', category: 'Vida Brasileira', label: 'Supermercados & Lojas' },
  { id: 'vida:churrasco', category: 'Vida Brasileira', label: 'Churrasco Brasileiro' },
  { id: 'vida:padaria-cafe', category: 'Vida Brasileira', label: 'Café da Manhã & Padaria' },
  { id: 'vida:natal-br', category: 'Vida Brasileira', label: 'Natal no Brasil' },
  { id: 'vida:biscoitos-chocolates', category: 'Vida Brasileira', label: 'Chocolates & Biscoitos' },
  { id: 'vida:feira-pastel', category: 'Vida Brasileira', label: 'Feira Livre & Comida de Rua' },
  { id: 'vida:infancia-brincadeiras', category: 'Vida Brasileira', label: 'Brincadeiras de Infância' },
  { id: 'vida:boteco-petiscos', category: 'Vida Brasileira', label: 'Petiscos de Boteco' },
  { id: 'vida:transporte-bancos-apps', category: 'Vida Brasileira', label: 'Bancos & Apps no Brasil' },
  { id: 'vida:reveillon-br', category: 'Vida Brasileira', label: 'Tradições de Réveillon' },
  { id: 'vida:promessas-ano-novo', category: 'Vida Brasileira', label: 'Metas & Promessas de Ano Novo' },
  { id: 'vida:cozinha-utensilios', category: 'Vida Brasileira', label: 'Utensílios de Cozinha BR' },
  { id: 'vida:despensa-cesta', category: 'Vida Brasileira', label: 'Despensa & Cesta Básica BR' },
  { id: 'vida:profissoes-oficios', category: 'Vida Brasileira', label: 'Profissões & Ofícios no Brasil' },
  { id: 'vida:festa-aniversario', category: 'Vida Brasileira', label: 'Festa de Aniversário BR' },
  { id: 'vida:sala-casa-br', category: 'Vida Brasileira', label: 'Móveis & Objetos de Casa' },
  { id: 'vida:hortalicas-feira', category: 'Vida Brasileira', label: 'Legumes & Verduras de Feira' },

  // Geografia
  { id: 'geografia:capitais', category: 'Geografia', label: 'Capitais do Brasil' },
  { id: 'geografia:estados-nordeste', category: 'Geografia', label: 'Estados do Nordeste' },
  { id: 'geografia:rios-br', category: 'Geografia', label: 'Rios do Brasil' },
  { id: 'geografia:cidades-nao-capitais', category: 'Geografia', label: 'Cidades (Não Capitais)' },
  { id: 'geografia:praias-br', category: 'Geografia', label: 'Praias do Brasil' },
  { id: 'geografia:bairros-rio-sp', category: 'Geografia', label: 'Bairros do Rio & SP' },
  { id: 'geografia:ilhas-br', category: 'Geografia', label: 'Ilhas Brasileiras' },
  { id: 'geografia:estados-sul-sudeste', category: 'Geografia', label: 'Estados Sul/Sudeste/Centro-Oeste' },
  { id: 'geografia:serras-picos', category: 'Geografia', label: 'Serras & Picos do Brasil' },
  { id: 'geografia:estados-norte', category: 'Geografia', label: 'Estados & Capitais do Norte' },
  { id: 'geografia:cidades-turisticas', category: 'Geografia', label: 'Destinos Turísticos BR' },
  { id: 'geografia:cidades-sp', category: 'Geografia', label: 'Cidades de São Paulo' },
  { id: 'geografia:cidades-mg', category: 'Geografia', label: 'Cidades de Minas Gerais' },
  { id: 'geografia:cachoeiras-lagoas', category: 'Geografia', label: 'Cachoeiras, Lagoas & Cânions' },
  { id: 'geografia:cidades-rj-ba', category: 'Geografia', label: 'Cidades do RJ & Bahia' },
  { id: 'geografia:balnearios-verao', category: 'Geografia', label: 'Balneários & Verão BR' },
  { id: 'geografia:cidades-sul', category: 'Geografia', label: 'Cidades da Região Sul' },
  { id: 'geografia:cidades-nordeste', category: 'Geografia', label: 'Cidades do Nordeste (Não Capitais)' },
  { id: 'geografia:cidades-centro-oeste', category: 'Geografia', label: 'Cidades do Centro-Oeste' },
  { id: 'geografia:baia-enseada-porto', category: 'Geografia', label: 'Baías, Portos & Estuários BR' },
  { id: 'geografia:grutas-cavernas', category: 'Geografia', label: 'Grutas, Cavernas & Chapadas' },
  { id: 'geografia:aeroportos-br', category: 'Geografia', label: 'Aeroportos do Brasil' },

  // Música & Entretenimento
  { id: 'musica:novelas', category: 'Música & Entretenimento', label: 'Novelas Brasileiras' },
  { id: 'musica:sertanejo', category: 'Música & Entretenimento', label: 'Sertanejo' },
  { id: 'musica:mpb', category: 'Música & Entretenimento', label: 'MPB & Bossa Nova' },
  { id: 'musica:rock-br', category: 'Música & Entretenimento', label: 'Rock Brasileiro' },
  { id: 'musica:pagode-samba', category: 'Música & Entretenimento', label: 'Samba & Pagode' },
  { id: 'musica:cinema-br', category: 'Música & Entretenimento', label: 'Cinema Brasileiro' },
  { id: 'musica:axe-forro', category: 'Música & Entretenimento', label: 'Axé, Forró & Piseiro' },
  { id: 'musica:atores-br', category: 'Música & Entretenimento', label: 'Atores & Atrizes BR' },
  { id: 'musica:humoristas-br', category: 'Música & Entretenimento', label: 'Humoristas Brasileiros' },
  { id: 'musica:funk-rap-trap', category: 'Música & Entretenimento', label: 'Funk, Rap & Trap BR' },
  { id: 'musica:hinos-br', category: 'Música & Entretenimento', label: 'Clássicos de Karaokê BR' },
  { id: 'musica:apresentadores-tv', category: 'Música & Entretenimento', label: 'Apresentadores de TV' },
  { id: 'musica:festivais-br', category: 'Música & Entretenimento', label: 'Festivais no Brasil' },
  { id: 'musica:desenhos-infantis-br', category: 'Música & Entretenimento', label: 'Desenhos & TV Infantil' },
  { id: 'musica:cantoras-pop-br', category: 'Música & Entretenimento', label: 'Cantoras Brasileiras' },
  { id: 'musica:casas-show-palcos', category: 'Música & Entretenimento', label: 'Casas de Show & Palcos BR' },
  { id: 'musica:series-br', category: 'Música & Entretenimento', label: 'Séries Brasileiras' },
  { id: 'musica:cantores-pop-br', category: 'Música & Entretenimento', label: 'Cantores Brasileiros' },
  { id: 'musica:diretores-cinema-br', category: 'Música & Entretenimento', label: 'Cineastas & Diretores BR' },
  { id: 'musica:realities-quadros-tv', category: 'Música & Entretenimento', label: 'Realities & Quadros de TV' },
  { id: 'musica:podcasts-youtubers-br', category: 'Música & Entretenimento', label: 'Criadores & Podcasts BR' },
  { id: 'musica:choro-instrumental-br', category: 'Música & Entretenimento', label: 'Choro & Música Instrumental' },

  // História
  { id: 'historia:presidentes', category: 'História', label: 'Presidentes do Brasil' },
  { id: 'historia:marcos-historicos', category: 'História', label: 'Marcos Históricos BR' },
  { id: 'historia:cidades-historicas', category: 'História', label: 'Cidades Históricas BR' },
  { id: 'historia:monumentos-unesco', category: 'História', label: 'Monumentos & UNESCO' },
  { id: 'historia:imperio', category: 'História', label: 'Brasil Colônia & Império' },
  { id: 'historia:moedas-economia', category: 'História', label: 'Moedas & Notas do Real' },
  { id: 'historia:batalhas-revoltas', category: 'História', label: 'Revoltas & Guerras BR' },
  { id: 'historia:bairros-praca-centro', category: 'História', label: 'Praças & Avenidas Icônicas' },
  { id: 'historia:inventores-cientistas', category: 'História', label: 'Cientistas & Arquitetos BR' },
  { id: 'historia:artes-modernismo', category: 'História', label: 'Artes Plásticas & Quadrinhos' },
  { id: 'historia:herois-lideres', category: 'História', label: 'Personalidades Históricas' },
  { id: 'historia:palacios-museus', category: 'História', label: 'Museus, Teatros & Palácios' },
  { id: 'historia:povos-indigenas', category: 'História', label: 'Povos Indígenas do Brasil' },
  { id: 'historia:jornais-emissoras', category: 'História', label: 'Emissoras, Jornais & Revistas' },
  { id: 'historia:brasilia-arquitetura', category: 'História', label: 'Brasília & Niemeyer' },
  { id: 'historia:feriados-datas-br', category: 'História', label: 'Feriados & Datas Cívicas BR' },
  { id: 'historia:fortes-igrejas-coloniais', category: 'História', label: 'Fortes & Igrejas Históricas' },
  { id: 'historia:imigracao-brasil', category: 'História', label: 'Imigração & Povos no Brasil' },
  { id: 'historia:ciclos-economicos', category: 'História', label: 'Ciclos Econômicos do Brasil' },
  { id: 'historia:mulheres-historia-br', category: 'História', label: 'Mulheres na História do Brasil' },
  { id: 'historia:ferrovias-bondes-portos', category: 'História', label: 'Trens, Bondes & Ferrovias BR' },
  { id: 'historia:navegacoes-tratados', category: 'História', label: 'Capitanias, Tratados & Bandeirantes' },

  // Esporte
  { id: 'esporte:clubes-serie-a', category: 'Esporte', label: 'Campeões Brasileiros' },
  { id: 'esporte:selecao-penta', category: 'Esporte', label: 'Campeões Mundiais (Penta)' },
  { id: 'esporte:estadios-br', category: 'Esporte', label: 'Estádios do Brasil' },
  { id: 'esporte:olimpicos-br', category: 'Esporte', label: 'Medalhistas Olímpicos BR' },
  { id: 'esporte:futebol-tecnicos', category: 'Esporte', label: 'Técnicos de Futebol' },
  { id: 'esporte:esportes-fora-futebol', category: 'Esporte', label: 'Ídolos Fora do Futebol' },
  { id: 'esporte:selecao-atual', category: 'Esporte', label: 'Seleção Brasileira (2010–2026)' },
  { id: 'esporte:classicos-estaduais', category: 'Esporte', label: 'Clubes Fora do Eixo Rio–SP' },
  { id: 'esporte:volei-br', category: 'Esporte', label: 'Vôlei Brasileiro' },
  { id: 'esporte:f1-automobilismo', category: 'Esporte', label: 'Fórmula 1 & Automobilismo' },
  { id: 'esporte:selecao-feminina', category: 'Esporte', label: 'Esporte Feminino BR' },
  { id: 'esporte:futebol-mundial-br', category: 'Esporte', label: 'Clubes Mundiais c/ Brasileiros' },
  { id: 'esporte:surf-skate-mma', category: 'Esporte', label: 'Surf, Skate & MMA' },
  { id: 'esporte:goleiros-camisa10', category: 'Esporte', label: 'Goleiros & Camisas 10' },
  { id: 'esporte:corridas-eventos-esportivos', category: 'Esporte', label: 'Campeonatos & Corridas BR' },
  { id: 'esporte:modalidades-olimpicas', category: 'Esporte', label: 'Modalidades Olímpicas' },
  { id: 'esporte:narradores-jornalistas', category: 'Esporte', label: 'Narradores & Comentaristas BR' },
  { id: 'esporte:mascotes-apelidos-clubes', category: 'Esporte', label: 'Mascotes de Clubes BR' },
  { id: 'esporte:basquete-tenis-natacao', category: 'Esporte', label: 'Basquete, Tênis & Natação BR' },
  { id: 'esporte:artes-marciais-judo', category: 'Esporte', label: 'Judô, Boxe & Lutas no Brasil' },
  { id: 'esporte:classicos-derbis-br', category: 'Esporte', label: 'Clássicos & Dérbis do Brasil' },
  { id: 'esporte:copa-libertadores', category: 'Esporte', label: 'Campeões da Libertadores' },

  // Cultura & Língua
  { id: 'cultura:girias', category: 'Cultura & Língua', label: 'Gírias Brasileiras' },
  { id: 'cultura:escritores', category: 'Cultura & Língua', label: 'Escritores & Poetas BR' },
  { id: 'cultura:festas-populares', category: 'Cultura & Língua', label: 'Festas Populares BR' },
  { id: 'cultura:ritmos-dancas', category: 'Cultura & Língua', label: 'Ritmos & Danças do Brasil' },
  { id: 'cultura:palavras-tupi', category: 'Cultura & Língua', label: 'Palavras de Origem Tupi' },
  { id: 'cultura:folclore', category: 'Cultura & Língua', label: 'Folclore Brasileiro' },
  { id: 'cultura:livros-br', category: 'Cultura & Língua', label: 'Livros Clássicos BR' },
  { id: 'cultura:instrumentos-br', category: 'Cultura & Língua', label: 'Instrumentos Brasileiros' },
  { id: 'cultura:ditados-br', category: 'Cultura & Língua', label: 'Ditados & Expressões BR' },
  { id: 'cultura:personagens-novela', category: 'Cultura & Língua', label: 'Personagens de Novela' },
  { id: 'cultura:escolas-samba', category: 'Cultura & Língua', label: 'Escolas de Samba' },
  { id: 'cultura:festas-juninas', category: 'Cultura & Língua', label: 'Tradições de Festa Junina' },
  { id: 'cultura:gastronomia-norte-sul', category: 'Cultura & Língua', label: 'Culinária Norte & Sul' },
  { id: 'cultura:artesanato-patrimonio', category: 'Cultura & Língua', label: 'Artesanato & Patrimônio BR' },
  { id: 'cultura:bebidas-regionais-sucos', category: 'Cultura & Língua', label: 'Sucos & Bebidas Regionais' },
  { id: 'cultura:palavras-africanas', category: 'Cultura & Língua', label: 'Palavras de Origem Africana' },
  { id: 'cultura:hq-quadrinhos-br', category: 'Cultura & Língua', label: 'Quadrinhos & Personagens BR' },
  { id: 'cultura:figuras-linguagem', category: 'Cultura & Língua', label: 'Figuras de Linguagem & Gramática' },
  { id: 'cultura:movimentos-literarios', category: 'Cultura & Língua', label: 'Escolas Literárias & Prêmios' },
  { id: 'cultura:palavras-estrangeirismos', category: 'Cultura & Língua', label: 'Estrangeirismos no Português BR' },
  { id: 'cultura:cordel-cantigas', category: 'Cultura & Língua', label: 'Cantigas de Roda & Cordel' },
  { id: 'cultura:museus-bibliotecas', category: 'Cultura & Língua', label: 'Museus & Bibliotecas do Brasil' },

  // Cultura Geral
  { id: 'geral:pratos-tipicos', category: 'Cultura Geral', label: 'Pratos Típicos Brasileiros' },
  { id: 'geral:fauna-br', category: 'Cultura Geral', label: 'Fauna Brasileira' },
  { id: 'geral:frutas-br', category: 'Cultura Geral', label: 'Frutas do Brasil' },
  { id: 'geral:biomas-parques', category: 'Cultura Geral', label: 'Parques Nacionais & Chapadas' },
  { id: 'geral:arvores-br', category: 'Cultura Geral', label: 'Árvores & Flora Brasileira' },
  { id: 'geral:queijos-laticinios', category: 'Cultura Geral', label: 'Queijos & Produtos Artesanais' },
  { id: 'geral:universidades-br', category: 'Cultura Geral', label: 'Universidades Brasileiras' },
  { id: 'geral:rodovias-pontes', category: 'Cultura Geral', label: 'Rodovias, Pontes & Túneis' },
  { id: 'geral:comida-nordestina', category: 'Cultura Geral', label: 'Culinária Nordestina' },
  { id: 'geral:comida-mineira', category: 'Cultura Geral', label: 'Culinária Mineira' },
  { id: 'geral:peixes-frutos-mar', category: 'Cultura Geral', label: 'Peixes & Frutos do Mar' },
  { id: 'geral:cidades-mundo-latam', category: 'Cultura Geral', label: 'Cidades da América do Sul' },
  { id: 'geral:carros-classicos-br', category: 'Cultura Geral', label: 'Carros Clássicos no Brasil' },
  { id: 'geral:paises-lingua-portuguesa', category: 'Cultura Geral', label: 'Fronteiras & Lusofonia' },
  { id: 'geral:capitais-litoraneas', category: 'Cultura Geral', label: 'Capitais Litorâneas BR' },
  { id: 'geral:capitais-europa', category: 'Cultura Geral', label: 'Capitais da Europa' },
  { id: 'geral:pedras-minerais-br', category: 'Cultura Geral', label: 'Pedras Preciosas & Minerais' },
  { id: 'geral:aves-passaros-br', category: 'Cultura Geral', label: 'Aves & Pássaros do Brasil' },
  { id: 'geral:flores-plantas-jardim', category: 'Cultura Geral', label: 'Flores & Plantas Ornamentais' },
  { id: 'geral:planetas-astronomia', category: 'Cultura Geral', label: 'Astronomia & Céu do Sul' },
  { id: 'geral:elementos-quimicos', category: 'Cultura Geral', label: 'Elementos Químicos' },
  { id: 'geral:cidades-mundo-global', category: 'Cultura Geral', label: 'Grandes Metrópoles do Mundo' },

  // Specials
  { id: 'praias:rio', category: 'Geografia', label: 'Praias do Rio de Janeiro' },
  { id: 'praias:nordeste', category: 'Geografia', label: 'Praias do Nordeste' },
  { id: 'praias:sul-sp', category: 'Geografia', label: 'Praias de SP & Sul' },
  { id: 'praias:surf', category: 'Esporte', label: 'Picos de Surf do Brasil' },
  { id: 'praias:agua-doce', category: 'Geografia', label: 'Praias de Rio & Ilhas BR' },
  { id: 'praias:sabores', category: 'Vida Brasileira', label: 'Comidas de Praia no Brasil' },
  { id: 'praias:cultura', category: 'Vida Brasileira', label: 'Cultura Praiana Brasileira' },
  { id: 'natal:ceia', category: 'Vida Brasileira', label: 'Ceia de Natal Brasileira' },
  { id: 'natal:doces', category: 'Vida Brasileira', label: 'Sobremesas de Natal BR' },
  { id: 'natal:filmes', category: 'Música & Entretenimento', label: 'Filmes de Natal' },
  { id: 'natal:musicas', category: 'Música & Entretenimento', label: 'Músicas de Natal BR' },
  { id: 'natal:simbolos', category: 'Cultura & Língua', label: 'Enfeites & Presépio' },
  { id: 'natal:bebidas-petiscos', category: 'Vida Brasileira', label: 'Bebidas & Castanhas de Natal' },
  { id: 'natal:tradicoes', category: 'Cultura & Língua', label: 'Tradições de Natal BR' },
  { id: 'sabores:pratos-regionais', category: 'Vida Brasileira', label: 'Pratos Regionais BR' },
  { id: 'sabores:boteco', category: 'Vida Brasileira', label: 'Petiscos de Boteco' },
  { id: 'sabores:queijos', category: 'Cultura & Língua', label: 'Queijos do Brasil' },
  { id: 'sabores:bebidas-tipicas', category: 'Vida Brasileira', label: 'Cachaças, Drinks & Bebidas BR' },
  { id: 'sabores:doces-fazenda', category: 'Vida Brasileira', label: 'Doces de Fazenda BR' },
  { id: 'sabores:temperos', category: 'Cultura Geral', label: 'Temperos & Pimentas BR' },
  { id: 'sabores:padaria', category: 'Vida Brasileira', label: 'Clássicos de Padaria BR' },
];

export const TOPIC_TAG_MAP = Object.fromEntries(TOPIC_TAGS.map((t) => [t.id, t]));

/**
 * Canonical topic super-families prevent overlapping tags across Classic,
 * Novelty Bank, and Special packs from bypassing cooldown rules.
 */
export const TOPIC_FAMILIES = {
  // Gastronomy & Brazilian daily life
  'vida:doces': 'family:doces-sobremesas',
  'natal:doces': 'family:doces-sobremesas',
  'sabores:doces-fazenda': 'family:doces-sobremesas',
  'vida:biscoitos-chocolates': 'family:doces-sobremesas',
  'vida:despensa-cesta': 'family:despensa-basica',

  'vida:salgados': 'family:salgados-padaria',
  'vida:padaria-cafe': 'family:salgados-padaria',
  'sabores:padaria': 'family:salgados-padaria',

  'vida:boteco-petiscos': 'family:boteco-rua',
  'sabores:boteco': 'family:boteco-rua',
  'vida:feira-pastel': 'family:boteco-rua',
  'praias:sabores': 'family:boteco-rua',

  'vida:bebidas-br': 'family:bebidas-br',
  'sabores:bebidas-tipicas': 'family:bebidas-br',
  'cultura:bebidas-regionais-sucos': 'family:bebidas-sucos',

  'geral:pratos-tipicos': 'family:culinaria-regional',
  'geral:comida-nordestina': 'family:culinaria-regional',
  'geral:comida-mineira': 'family:culinaria-regional',
  'cultura:gastronomia-norte-sul': 'family:culinaria-regional',
  'sabores:pratos-regionais': 'family:culinaria-regional',
  'vida:churrasco': 'family:churrasco',

  'geral:queijos-laticinios': 'family:queijos-artesanais',
  'sabores:queijos': 'family:queijos-artesanais',
  'sabores:temperos': 'family:temperos-ervas',
  'vida:hortalicas-feira': 'family:hortalicas-feira',

  'vida:marcas-br': 'family:marcas-varejo',
  'vida:supermercados-lojas': 'family:marcas-varejo',
  'vida:transporte-bancos-apps': 'family:servicos-digitais',
  'vida:sala-casa-br': 'family:moveis-lar',
  'vida:tv-programas': 'family:tv-brasileira',
  'musica:apresentadores-tv': 'family:tv-brasileira',
  'musica:realities-quadros-tv': 'family:tv-brasileira',
  'vida:infancia-brincadeiras': 'family:infancia-festas',
  'vida:festa-aniversario': 'family:infancia-festas',
  'vida:cozinha-utensilios': 'family:casa-cozinha',
  'vida:profissoes-oficios': 'family:profissoes',
  'praias:cultura': 'family:praia-cultura',

  // Seasonal families
  'vida:natal-br': 'family:natal',
  'natal:ceia': 'family:natal',
  'natal:filmes': 'family:natal',
  'natal:musicas': 'family:natal',
  'natal:simbolos': 'family:natal',
  'natal:bebidas-petiscos': 'family:natal',
  'natal:tradicoes': 'family:natal',
  'vida:reveillon-br': 'family:reveillon',
  'vida:promessas-ano-novo': 'family:ano-novo-metas',

  // Geography families
  'geografia:praias-br': 'family:praias',
  'praias:rio': 'family:praias',
  'praias:nordeste': 'family:praias',
  'praias:sul-sp': 'family:praias',
  'praias:agua-doce': 'family:praias',
  'geografia:balnearios-verao': 'family:balnearios-litoral',
  'geografia:ilhas-br': 'family:ilhas-costa',
  'geografia:baia-enseada-porto': 'family:ilhas-costa',

  'geografia:capitais': 'family:capitais-br',
  'geral:capitais-litoraneas': 'family:capitais-br',
  'geografia:estados-nordeste': 'family:estados-regioes',
  'geografia:estados-sul-sudeste': 'family:estados-regioes',
  'geografia:estados-norte': 'family:estados-regioes',

  'geografia:cidades-nao-capitais': 'family:cidades-interior',
  'geografia:cidades-turisticas': 'family:cidades-interior',
  'geografia:cidades-sp': 'family:cidades-sp',
  'geografia:cidades-mg': 'family:cidades-mg',
  'geografia:cidades-rj-ba': 'family:cidades-rj-ba',
  'geografia:cidades-sul': 'family:cidades-sul',
  'geografia:cidades-nordeste': 'family:cidades-nordeste',
  'geografia:cidades-centro-oeste': 'family:cidades-centro-oeste',
  'geografia:bairros-rio-sp': 'family:bairros-avenidas',
  'historia:bairros-praca-centro': 'family:bairros-avenidas',

  'geografia:rios-br': 'family:aguas-rios',
  'geografia:cachoeiras-lagoas': 'family:aguas-rios',
  'geografia:serras-picos': 'family:relevo-parques',
  'geografia:grutas-cavernas': 'family:relevo-parques',
  'geral:biomas-parques': 'family:relevo-parques',
  'geografia:aeroportos-br': 'family:infraestrutura-br',
  'geral:rodovias-pontes': 'family:infraestrutura-br',

  // Music & Entertainment families
  'musica:novelas': 'family:novelas-teledramaturgia',
  'cultura:personagens-novela': 'family:novelas-teledramaturgia',
  'musica:series-br': 'family:series-streaming',
  'musica:atores-br': 'family:atores-cinema',
  'musica:cinema-br': 'family:cinema-br',
  'musica:diretores-cinema-br': 'family:cinema-br',
  'musica:sertanejo': 'family:sertanejo-forro',
  'musica:axe-forro': 'family:sertanejo-forro',
  'musica:mpb': 'family:mpb-bossa',
  'musica:choro-instrumental-br': 'family:mpb-bossa',
  'musica:rock-br': 'family:rock-br',
  'musica:pagode-samba': 'family:samba-pagode',
  'cultura:escolas-samba': 'family:samba-pagode',
  'musica:funk-rap-trap': 'family:urbano-pop',
  'musica:cantoras-pop-br': 'family:vozes-br',
  'musica:cantores-pop-br': 'family:vozes-br',
  'musica:hinos-br': 'family:karaoke-hits',
  'musica:humoristas-br': 'family:humor-br',
  'musica:festivais-br': 'family:festivais-palcos',
  'musica:casas-show-palcos': 'family:palcos-shows',
  'musica:desenhos-infantis-br': 'family:infantil-hq',
  'cultura:hq-quadrinhos-br': 'family:infantil-hq',
  'musica:podcasts-youtubers-br': 'family:digital-criadores',

  // History families
  'historia:presidentes': 'family:politica-republica',
  'historia:marcos-historicos': 'family:historia-marcos',
  'historia:batalhas-revoltas': 'family:historia-conflitos',
  'historia:imperio': 'family:colonia-imperio',
  'historia:navegacoes-tratados': 'family:colonia-imperio',
  'historia:ciclos-economicos': 'family:economia-historia',
  'historia:moedas-economia': 'family:economia-historia',
  'historia:cidades-historicas': 'family:patrimonio-historico',
  'historia:monumentos-unesco': 'family:patrimonio-historico',
  'historia:fortes-igrejas-coloniais': 'family:patrimonio-historico',
  'historia:palacios-museus': 'family:museus-palacios',
  'cultura:museus-bibliotecas': 'family:museus-palacios',
  'historia:brasilia-arquitetura': 'family:arquitetura-br',
  'historia:inventores-cientistas': 'family:ciencia-inovacao',
  'historia:artes-modernismo': 'family:artes-visuais',
  'historia:herois-lideres': 'family:personalidades-historia',
  'historia:mulheres-historia-br': 'family:personalidades-historia',
  'historia:povos-indigenas': 'family:povos-origens',
  'historia:imigracao-brasil': 'family:povos-origens',
  'historia:jornais-emissoras': 'family:imprensa-midia',
  'historia:feriados-datas-br': 'family:datas-civicas',
  'historia:ferrovias-bondes-portos': 'family:ferrovias-transporte',

  // Sports families
  'esporte:clubes-serie-a': 'family:clubes-br',
  'esporte:classicos-estaduais': 'family:clubes-br',
  'esporte:mascotes-apelidos-clubes': 'family:clubes-br',
  'esporte:classicos-derbis-br': 'family:derbis-torneios',
  'esporte:copa-libertadores': 'family:futebol-internacional',
  'esporte:futebol-mundial-br': 'family:futebol-internacional',
  'esporte:selecao-penta': 'family:selecao-br',
  'esporte:selecao-atual': 'family:selecao-br',
  'esporte:goleiros-camisa10': 'family:craques-futebol',
  'esporte:futebol-tecnicos': 'family:tecnicos-futebol',
  'esporte:estadios-br': 'family:estadios-br',
  'esporte:olimpicos-br': 'family:olimpicos-br',
  'esporte:esportes-fora-futebol': 'family:olimpicos-br',
  'esporte:selecao-feminina': 'family:esporte-feminino',
  'esporte:volei-br': 'family:volei-br',
  'esporte:f1-automobilismo': 'family:automobilismo',
  'esporte:surf-skate-mma': 'family:acao-lutas',
  'praias:surf': 'family:acao-lutas',
  'esporte:artes-marciais-judo': 'family:artes-marciais',
  'esporte:basquete-tenis-natacao': 'family:quadra-piscina',
  'esporte:corridas-eventos-esportivos': 'family:eventos-esportivos',
  'esporte:modalidades-olimpicas': 'family:modalidades-esporte',
  'esporte:narradores-jornalistas': 'family:midia-esportiva',

  // Culture & Language families
  'cultura:girias': 'family:lingua-expressao',
  'cultura:ditados-br': 'family:lingua-expressao',
  'cultura:palavras-tupi': 'family:etimologia-tupi',
  'cultura:palavras-africanas': 'family:etimologia-africana',
  'cultura:palavras-estrangeirismos': 'family:etimologia-estrangeira',
  'cultura:figuras-linguagem': 'family:gramatica-estilistica',
  'cultura:escritores': 'family:literatura-br',
  'cultura:livros-br': 'family:literatura-br',
  'cultura:movimentos-literarios': 'family:literatura-escolas',
  'cultura:festas-populares': 'family:festas-folclore',
  'cultura:festas-juninas': 'family:festas-juninas',
  'cultura:folclore': 'family:folclore-lendas',
  'cultura:ritmos-dancas': 'family:ritmos-instrumentos',
  'cultura:instrumentos-br': 'family:ritmos-instrumentos',
  'cultura:cordel-cantigas': 'family:tradicao-oral',
  'cultura:artesanato-patrimonio': 'family:artesanato-br',

  // General Knowledge families
  'geral:fauna-br': 'family:fauna-br',
  'geral:aves-passaros-br': 'family:aves-br',
  'geral:peixes-frutos-mar': 'family:pescado-mar',
  'geral:frutas-br': 'family:frutas-flora',
  'geral:arvores-br': 'family:arvores-flora',
  'geral:flores-plantas-jardim': 'family:flores-jardim',
  'geral:universidades-br': 'family:educacao-br',
  'geral:carros-classicos-br': 'family:automoveis-br',
  'geral:cidades-mundo-latam': 'family:mundo-latam',
  'geral:paises-lingua-portuguesa': 'family:mundo-lusofonia',
  'geral:capitais-europa': 'family:mundo-europa',
  'geral:cidades-mundo-global': 'family:mundo-metropoles',
  'geral:pedras-minerais-br': 'family:geologia-minerais',
  'geral:planetas-astronomia': 'family:astronomia',
  'geral:elementos-quimicos': 'family:ciencia-quimica',
};

export function getTopicFamily(tagOrQuestion) {
  const tag =
    typeof tagOrQuestion === 'string'
      ? tagOrQuestion.trim()
      : inferTopicTag(tagOrQuestion);
  if (!tag) return 'family:misc';
  return TOPIC_FAMILIES[tag] || `family:${tag}`;
}

export function computePromptHash(prompt) {
  return normalizePt(prompt || '').replace(/\s+/g, ' ').trim();
}

const PROMPT_STOPWORDS = new Set([
  'a', 'ao', 'aos', 'as', 'com', 'como', 'da', 'das', 'de', 'do', 'dos', 'e', 'em',
  'na', 'nas', 'no', 'nos', 'o', 'os', 'ou', 'para', 'pela', 'pelas', 'pelo', 'pelos',
  'por', 'que', 'se', 'sem', 'sob', 'sobre', 'um', 'uma', 'uns', 'umas',
  // Boilerplate question framing words in Voltinha Brasil prompts
  'diga', 'cite', 'nomeie', 'escolha', 'qual', 'quais', 'algo', 'algum', 'alguma',
  'brasil', 'brasileiro', 'brasileira', 'brasileiros', 'brasileiras', 'br',
  'famoso', 'famosa', 'famosos', 'famosas', 'classico', 'classica', 'classicos', 'classicas',
  'tipico', 'tipica', 'tipicos', 'tipicas', 'popular', 'populares', 'tradicional', 'tradicionais',
  'grande', 'grandes', 'muito', 'muita', 'todo', 'toda', 'todos', 'todas', 'mundo',
  'conhecido', 'conhecida', 'iconico', 'iconica', 'marcante', 'importante', 'famosa',
  'nao', 'fora', 'entre', 'usado', 'usada', 'feito', 'feita', 'tem', 'sabe', 'marcou',
]);

/**
 * Extracts normalized, meaningful content keywords from a prompt, stripping
 * parentheticals, gender suffixes like "(a)", punctuation, and generic framing words.
 */
export function extractPromptKeywords(prompt) {
  const cleaned = String(prompt || '')
    .replace(/\([ao]s?\)/gi, '')
    .replace(/\([^)]*\)/g, ' ');
  const tokens = normalizePt(cleaned)
    .split(/[^a-z0-9]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !PROMPT_STOPWORDS.has(t));

  // Light Portuguese plural stemming so "praias" === "praia", "doces" === "doce"
  const stemmed = tokens.map((tok) => {
    if (tok.length > 5 && tok.endsWith('oes')) return `${tok.slice(0, -3)}ao`;
    if (tok.length > 4 && tok.endsWith('es') && !tok.endsWith('ses')) return tok.slice(0, -2);
    if (tok.length > 4 && tok.endsWith('s') && !tok.endsWith('ss')) return tok.slice(0, -1);
    return tok;
  });

  return Array.from(new Set(stemmed));
}

/**
 * Computes Jaccard similarity and Overlap Coefficient between two prompts.
 */
export function computePromptSimilarity(promptA, promptB) {
  const kwA = extractPromptKeywords(promptA);
  const kwB = extractPromptKeywords(promptB);
  if (kwA.length === 0 || kwB.length === 0) {
    return { jaccard: 0, overlap: 0, sharedCount: 0, sharedKeywords: [] };
  }
  const setB = new Set(kwB);
  const sharedKeywords = kwA.filter((k) => setB.has(k));
  const sharedCount = sharedKeywords.length;
  const unionSize = new Set([...kwA, ...kwB]).size;
  const minSize = Math.min(kwA.length, kwB.length);
  return {
    jaccard: unionSize > 0 ? sharedCount / unionSize : 0,
    overlap: minSize > 0 ? sharedCount / minSize : 0,
    sharedCount,
    sharedKeywords,
  };
}

/**
 * Catches reworded or parenthetical duplicate prompts:
 * exact normalized hash match OR (sharedCount >= 2 AND (Jaccard >= 0.45 OR Overlap >= 0.65)).
 */
export function arePromptsTooSimilar(promptA, promptB) {
  const ha = computePromptHash(promptA);
  const hb = computePromptHash(promptB);
  if (!ha || !hb) return false;
  if (ha === hb) return true;
  const sim = computePromptSimilarity(promptA, promptB);
  return sim.sharedCount >= 2 && (sim.jaccard >= 0.45 || sim.overlap >= 0.65);
}

/**
 * Brazil Southern-Hemisphere seasonal gating for automated scheduling.
 * - Natal / Papai Noel / Presépio -> December only (month === 12)
 * - Ano Novo / Réveillon / 1º de janeiro -> Dec 30–31 and Jan 1–6
 * - Carnaval / Bloco de Carnaval / Marchinha -> Jan–Mar (months 1–3)
 * - Festa Junina / São João / Arraiá / Quadrilha -> May–Jul (months 5–7)
 * - Páscoa / Ovo de Páscoa -> Mar–Apr (months 3–4)
 * - Explicit Winter / Cold themes (inverno, fondue de inverno, geada, nevasca) -> May–Sep (months 5–9)
 * - Explicit Peak Summer themes (calorão de verão, praia de verão) -> Nov–Mar (months 11–12, 1–3)
 */
export function isPromptAllowedInMonth(prompt, dateStr) {
  const norm = normalizePt(prompt || '');
  if (!norm) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''))) return true;

  const month = Number(dateStr.slice(5, 7));
  const day = Number(dateStr.slice(8, 10));

  // Christmas / Natal (strictly December)
  if (
    /\bnatal\b/.test(norm) ||
    /\bnatalin[oa]s?\b/.test(norm) ||
    norm.includes('papai noel') ||
    norm.includes('presepio') ||
    norm.includes('ceia de natal') ||
    norm.includes('arvore de natal')
  ) {
    return month === 12;
  }

  // New Year / Réveillon (Dec 30 – Jan 6)
  if (
    norm.includes('reveillon') ||
    norm.includes('ano novo') ||
    norm.includes('virada de ano') ||
    norm.includes('virada do ano') ||
    norm.includes('1o de janeiro') ||
    norm.includes('primeiro de janeiro')
  ) {
    return (month === 12 && day >= 30) || (month === 1 && day <= 6);
  }

  // Carnaval (Jan–Mar)
  if (
    /\bcarnaval\b/.test(norm) ||
    norm.includes('bloco de carnaval') ||
    norm.includes('marchinha') ||
    norm.includes('folia de momo')
  ) {
    return month >= 1 && month <= 3;
  }

  // Festas Juninas / São João (May–Jul)
  if (
    norm.includes('festa junina') ||
    norm.includes('festas juninas') ||
    norm.includes('sao joao') ||
    norm.includes('arraia') ||
    norm.includes('quadrilha junina')
  ) {
    return month >= 5 && month <= 7;
  }

  // Easter / Páscoa (Mar–Apr)
  if (/\bpascoa\b/.test(norm) || norm.includes('ovo de pascoa')) {
    return month === 3 || month === 4;
  }

  // Southern Hemisphere Winter-specific prompts (May–Sep)
  if (
    /\binverno\b/.test(norm) ||
    norm.includes('frio da serra') ||
    norm.includes('nevasca') ||
    norm.includes('geada') ||
    norm.includes('fondue')
  ) {
    return month >= 5 && month <= 9;
  }

  // Southern Hemisphere Peak Summer-specific prompts (Nov–Mar)
  if (
    norm.includes('alto verao') ||
    norm.includes('calorao de verao') ||
    norm.includes('ferias de verao') ||
    norm.includes('destino de verao')
  ) {
    return month >= 11 || month <= 3;
  }

  return true;
}

export function matchKnownTopicTag(prompt) {
  const p = normalizePt(String(prompt || ''));
  if (!p) return null;

  if (p.includes('promessa') || (p.includes('ano novo') && (p.includes('meta') || p.includes('resolucao')))) {
    return 'vida:promessas-ano-novo';
  }
  if (p.includes('reveillon') || p.includes('supersticao')) return 'vida:reveillon-br';
  if (p.includes('natal')) return 'vida:natal-br';
  if (p.includes('despensa') || p.includes('cesta basica')) return 'vida:despensa-cesta';
  if (p.includes('sala de estar') || p.includes('movel')) return 'vida:sala-casa-br';
  if (p.includes('hortalica') || p.includes('verdura') || p.includes('legume')) return 'vida:hortalicas-feira';
  if (p.includes('doce') || p.includes('sobremesa')) return 'vida:doces';
  if (p.includes('salgado')) return 'vida:salgados';
  if (p.includes('churrasco')) return 'vida:churrasco';
  if (p.includes('padaria') || p.includes('cafe da manha')) return 'vida:padaria-cafe';
  if (p.includes('supermercado') || p.includes('farmacia')) return 'vida:supermercados-lojas';
  if (p.includes('cerveja') || p.includes('refrigerante')) return 'vida:bebidas-br';
  if (p.includes('marca')) return 'vida:marcas-br';
  if (p.includes('programa de tv')) return 'vida:tv-programas';
  if (p.includes('boteco') || p.includes('petisco')) return 'vida:boteco-petiscos';
  if (p.includes('utensilio') || p.includes('cozinha')) return 'vida:cozinha-utensilios';
  if (p.includes('profissao') || p.includes('oficio')) return 'vida:profissoes-oficios';
  if (p.includes('aniversario')) return 'vida:festa-aniversario';

  if (p.includes('aeroporto')) return 'geografia:aeroportos-br';
  if (p.includes('balneario') || p.includes('destino de verao')) return 'geografia:balnearios-verao';
  if (p.includes('gruta') || p.includes('caverna')) return 'geografia:grutas-cavernas';
  if (p.includes('baia') || p.includes('enseada') || p.includes('porto maritimo')) return 'geografia:baia-enseada-porto';
  if (p.includes('ilha')) return 'geografia:ilhas-br';
  if (p.includes('capital') && p.includes('europ')) return 'geral:capitais-europa';
  if (p.includes('capital') && p.includes('litor')) return 'geral:capitais-litoraneas';
  if (p.includes('capital')) return 'geografia:capitais';
  if (p.includes('praia')) return 'geografia:praias-br';
  if (p.includes('serra') || p.includes('pico') || p.includes('morro')) return 'geografia:serras-picos';
  if (p.includes('cachoeira') || p.includes('lagoa') || p.includes('canion')) return 'geografia:cachoeiras-lagoas';
  if (p.includes('rio')) return 'geografia:rios-br';
  if (p.includes('bairro')) return 'geografia:bairros-rio-sp';

  if (p.includes('casa de show') || p.includes('sala de concerto') || p.includes('palco musical')) {
    return 'musica:casas-show-palcos';
  }
  if (p.includes('serie brasileira') || p.includes('minisserie')) return 'musica:series-br';
  if (p.includes('novela')) return 'musica:novelas';
  if (p.includes('sertanej')) return 'musica:sertanejo';
  if (p.includes('mpb') || p.includes('bossa')) return 'musica:mpb';
  if (p.includes('choro') || p.includes('instrumental')) return 'musica:choro-instrumental-br';
  if (p.includes('rock')) return 'musica:rock-br';
  if (p.includes('samba') || p.includes('pagode')) return 'musica:pagode-samba';
  if (p.includes('diretor') || p.includes('cineasta')) return 'musica:diretores-cinema-br';
  if (p.includes('filme')) return 'musica:cinema-br';
  if (p.includes('ator') || p.includes('atriz')) return 'musica:atores-br';
  if (p.includes('humorista')) return 'musica:humoristas-br';
  if (p.includes('festival')) return 'musica:festivais-br';
  if (p.includes('reality') || p.includes('quadro de tv')) return 'musica:realities-quadros-tv';
  if (p.includes('podcast') || p.includes('youtuber') || p.includes('criador de conteudo')) {
    return 'musica:podcasts-youtubers-br';
  }

  if (p.includes('feriado') || p.includes('data civica')) return 'historia:feriados-datas-br';
  if (p.includes('forte') || p.includes('igreja historica')) return 'historia:fortes-igrejas-coloniais';
  if (p.includes('imigracao') || p.includes('imigrante')) return 'historia:imigracao-brasil';
  if (p.includes('ciclo economico') || p.includes('ciclo do')) return 'historia:ciclos-economicos';
  if (p.includes('ferrovia') || p.includes('bonde') || p.includes('maria fumaca')) {
    return 'historia:ferrovias-bondes-portos';
  }
  if (p.includes('presidente')) return 'historia:presidentes';
  if (p.includes('unesco') || p.includes('monumento')) return 'historia:monumentos-unesco';
  if (p.includes('imperio') || p.includes('colonia')) return 'historia:imperio';
  if (p.includes('museu') || p.includes('palacio')) return 'historia:palacios-museus';
  if (p.includes('indigena')) return 'historia:povos-indigenas';

  if (p.includes('modalidade') && p.includes('olimpic')) return 'esporte:modalidades-olimpicas';
  if (p.includes('narrador') || p.includes('comentarista')) return 'esporte:narradores-jornalistas';
  if (p.includes('mascote')) return 'esporte:mascotes-apelidos-clubes';
  if (p.includes('libertadores')) return 'esporte:copa-libertadores';
  if (p.includes('classico') || p.includes('derbi')) return 'esporte:classicos-derbis-br';
  if (p.includes('judo') || p.includes('boxe') || p.includes('jiu-jitsu')) return 'esporte:artes-marciais-judo';
  if (p.includes('estadio')) return 'esporte:estadios-br';
  if (p.includes('tecnico')) return 'esporte:futebol-tecnicos';
  if (p.includes('olimpic')) return 'esporte:olimpicos-br';
  if (p.includes('volei')) return 'esporte:volei-br';
  if (p.includes('formula 1') || p.includes('piloto')) return 'esporte:f1-automobilismo';
  if (p.includes('clube')) return 'esporte:clubes-serie-a';

  if (p.includes('origem africana') || p.includes('raiz africana') || p.includes('ioruba') || p.includes('banto')) {
    return 'cultura:palavras-africanas';
  }
  if (p.includes('estrangeirismo') || p.includes('ingles')) return 'cultura:palavras-estrangeirismos';
  if (p.includes('figura de linguagem') || p.includes('gramatica')) return 'cultura:figuras-linguagem';
  if (p.includes('quadrinho') || p.includes('tirinha')) return 'cultura:hq-quadrinhos-br';
  if (p.includes('cantiga') || p.includes('cordel')) return 'cultura:cordel-cantigas';
  if (p.includes('escritor') || p.includes('poeta')) return 'cultura:escritores';
  if (p.includes('giria')) return 'cultura:girias';
  if (p.includes('folclore')) return 'cultura:folclore';
  if (p.includes('instrumento')) return 'cultura:instrumentos-br';
  if (p.includes('escola de samba')) return 'cultura:escolas-samba';
  if (p.includes('festa junina')) return 'cultura:festas-juninas';

  if (p.includes('pedra preciosa') || p.includes('mineral') || p.includes('gema')) return 'geral:pedras-minerais-br';
  if (p.includes('ave') || p.includes('passaro')) return 'geral:aves-passaros-br';
  if (p.includes('flor') || p.includes('jardim')) return 'geral:flores-plantas-jardim';
  if (p.includes('planeta') || p.includes('constelacao') || p.includes('astro')) return 'geral:planetas-astronomia';
  if (p.includes('elemento quimico') || p.includes('tabela periodica')) return 'geral:elementos-quimicos';
  if (p.includes('prato')) return 'geral:pratos-tipicos';
  if (p.includes('animal') || p.includes('fauna')) return 'geral:fauna-br';
  if (p.includes('fruta')) return 'geral:frutas-br';
  if (p.includes('arvore') || p.includes('planta')) return 'geral:arvores-br';
  if (p.includes('queijo')) return 'geral:queijos-laticinios';
  if (p.includes('universidade')) return 'geral:universidades-br';
  if (p.includes('rodovia') || p.includes('ponte')) return 'geral:rodovias-pontes';

  return null;
}

export function inferTopicTag(questionOrPrompt, categoryHint = '') {
  const isObj = questionOrPrompt && typeof questionOrPrompt === 'object';
  if (isObj && questionOrPrompt.topicTag) return questionOrPrompt.topicTag;
  const rawPrompt = isObj ? questionOrPrompt.prompt || '' : String(questionOrPrompt || '');
  const matched = matchKnownTopicTag(rawPrompt);
  if (matched) return matched;

  const cat = isObj ? questionOrPrompt.category || categoryHint || '' : categoryHint || '';
  if (cat === 'Vida Brasileira') return 'vida:doces';
  if (cat === 'Geografia') return 'geografia:capitais';
  if (cat === 'Música & Entretenimento') return 'musica:novelas';
  if (cat === 'História') return 'historia:marcos-historicos';
  if (cat === 'Esporte') return 'esporte:clubes-serie-a';
  if (cat === 'Cultura & Língua') return 'cultura:girias';
  return 'geral:pratos-tipicos';
}

export function daysApartAbs(dateA, dateB) {
  if (!dateA || !dateB) return 9999;
  const a = new Date(`${dateA}T00:00:00Z`);
  const b = new Date(`${dateB}T00:00:00Z`);
  return Math.abs(Math.round((b - a) / 86400000));
}

export function daysBetweenSigned(dateA, dateB) {
  if (!dateA || !dateB) return 0;
  const a = new Date(`${dateA}T00:00:00Z`);
  const b = new Date(`${dateB}T00:00:00Z`);
  return Math.round((b - a) / 86400000);
}

const DEFAULT_ANCHOR_DATE = '2026-12-17';
const DEFAULT_ANCHOR_NUMBER = 1;

/**
 * Deterministically computes the chronological daily edition number for a given
 * YYYY-MM-DD date, anchored to the first daily journey (#001 on 2026-12-17).
 * Includes collision-safe fallback if the computed number is already occupied by a different date.
 */
export function getDailyJourneyNumberForDate(dateStr, existingJourneys = []) {
  const daily = (existingJourneys || []).filter(
    (j) =>
      j &&
      !j.isSpecial &&
      !j.isSub15 &&
      !j.isThemedPack &&
      /^\d{4}-\d{2}-\d{2}$/.test(String(j.dateStr || '')) &&
      Number(j.number) > 0
  );

  // If this exact date already exists as a daily journey, preserve its number
  const existingForDate = daily.find((j) => j.dateStr === dateStr);
  if (existingForDate) {
    return Number(existingForDate.number);
  }

  // Anchor to #001 (or earliest daily journey if #001 is missing)
  const anchorOne = daily.find((j) => Number(j.number) === 1);
  const sortedByDate = [...daily].sort(
    (a, b) => a.dateStr.localeCompare(b.dateStr) || Number(a.number) - Number(b.number)
  );
  const anchor = anchorOne || sortedByDate[0] || {
    dateStr: DEFAULT_ANCHOR_DATE,
    number: DEFAULT_ANCHOR_NUMBER,
  };

  const occupiedNumbers = new Set();
  const occupiedIds = new Set();
  for (const j of existingJourneys || []) {
    if (!j || j.isSpecial || j.isSub15 || j.isThemedPack) continue;
    if (Number(j.number) > 0) occupiedNumbers.add(Number(j.number));
    if (j.id) occupiedIds.add(String(j.id));
  }

  const maxNum = daily.reduce((m, j) => Math.max(m, Number(j.number) || 0), 0);

  if (/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''))) {
    const offset = daysBetweenSigned(anchor.dateStr, dateStr);
    const candidate = Number(anchor.number) + offset;
    const candidateId = String(candidate).padStart(3, '0');
    if (candidate >= 1 && !occupiedNumbers.has(candidate) && !occupiedIds.has(candidateId)) {
      return candidate;
    }
  }

  // Collision-safe fallback: next unused integer strictly greater than current max
  let fallback = Math.max(1, maxNum + 1);
  while (occupiedNumbers.has(fallback) || occupiedIds.has(String(fallback).padStart(3, '0'))) {
    fallback += 1;
  }
  return fallback;
}

export function getSuggestedRouteForDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')) return 'estrada_real';
  const dow = new Date(`${dateStr}T12:00:00Z`).getUTCDay();
  const map = {
    1: 'estrada_real',
    2: 'rio_santos',
    3: 'litoral_nordestino',
    4: 'serra_gaucha',
    5: 'pantanal',
    6: 'amazonia',
    0: 'chapada_diamantina',
  };
  return map[dow] || 'estrada_real';
}

export function addDaysToDateStr(dateStr, days = 1) {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Given all journeys and today's America/Sao_Paulo YYYY-MM-DD date string,
 * resolves which journey is active today, which are past archive journeys,
 * and which are future scheduled journeys (hidden from players until São Paulo midnight).
 */
export function partitionJourneysByLisbonDate(allJourneys, todayLisbonStr) {
  const sorted = [...allJourneys].sort(
    (a, b) => (a.dateStr || '').localeCompare(b.dateStr || '') || (a.number || 0) - (b.number || 0)
  );

  const liveOrPast = sorted.filter((j) => (j.dateStr || '') <= todayLisbonStr);
  const upcoming = sorted.filter((j) => (j.dateStr || '') > todayLisbonStr);

  // Exact match for todayLisbonStr among regular daily journeys wins; special & sub15 editions never hijack Today
  const dailyLiveOrPast = liveOrPast.filter((j) => !j.isSpecial && !j.isSub15);
  const exactToday = dailyLiveOrPast.find((j) => j.dateStr === todayLisbonStr);
  const todayJourney =
    exactToday ||
    dailyLiveOrPast[dailyLiveOrPast.length - 1] ||
    liveOrPast[liveOrPast.length - 1] ||
    sorted[sorted.length - 1] ||
    null;
  const pastJourneys = liveOrPast.filter((j) => todayJourney && j.id !== todayJourney.id).reverse();

  return {
    todayJourney,
    pastJourneys,
    upcomingJourneys: upcoming,
    allVisibleJourneys: todayJourney ? [todayJourney, ...pastJourneys] : [],
  };
}

/**
 * Computes which topicTags are currently on cooldown for a target dateStr.
 */
export function getTopicCooldownMap(targetDateStr, existingJourneys, cooldownDays = DEFAULT_COOLDOWN_DAYS) {
  const cooldownMap = {};
  for (const j of existingJourneys || []) {
    if (j.isSub15 || j.isThemedPack) continue;
    const gap = daysApartAbs(j.dateStr, targetDateStr);
    if (gap >= cooldownDays) continue;
    for (const q of j.questions || []) {
      const tag = inferTopicTag(q);
      if (!cooldownMap[tag] || gap < cooldownMap[tag].daysApart) {
        cooldownMap[tag] = {
          tag,
          family: getTopicFamily(tag),
          daysApart: gap,
          journeyNumber: j.number,
          dateStr: j.dateStr,
          prompt: q.prompt,
        };
      }
    }
  }
  return cooldownMap;
}

/**
 * Computes which canonical topic super-families are currently on cooldown for a target dateStr.
 */
export function getSuperFamilyCooldownMap(
  targetDateStr,
  existingJourneys,
  superFamilyCooldownDays = SUPER_FAMILY_COOLDOWN_DAYS
) {
  const familyMap = {};
  for (const j of existingJourneys || []) {
    if (j.isSub15 || j.isThemedPack) continue;
    const gap = daysApartAbs(j.dateStr, targetDateStr);
    if (gap >= superFamilyCooldownDays) continue;
    for (const q of j.questions || []) {
      const tag = inferTopicTag(q);
      const family = getTopicFamily(tag);
      if (!familyMap[family] || gap < familyMap[family].daysApart) {
        familyMap[family] = {
          family,
          tag,
          daysApart: gap,
          journeyNumber: j.number,
          dateStr: j.dateStr,
          prompt: q.prompt,
        };
      }
    }
  }
  return familyMap;
}

/**
 * Validates a candidate journey before scheduling:
 * - Date format & uniqueness
 * - All 7 questions present with >= 5 answers and valid km tiers
 * - Tracks closest historical date gap per promptHash (180d exact reuse cooldown)
 * - Checks fuzzy prompt similarity (120d cooldown) to catch reworded/parenthetical duplicates
 * - Checks topicTag cooldown (60d default) AND canonical super-family cooldown (30d)
 * - Checks Brazil Southern Hemisphere seasonal gating
 */
export function validateCandidateJourney(
  { dateStr, questions, allowCooldownOverride = false },
  existingJourneys,
  cooldownDays = DEFAULT_COOLDOWN_DAYS
) {
  const errors = [];
  const warnings = [];

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')) {
    errors.push('Informe uma data válida no formato AAAA-MM-DD.');
  } else {
    const dateTaken = (existingJourneys || []).find(
      (j) => !j.isSpecial && !j.isSub15 && j.dateStr === dateStr
    );
    if (dateTaken) {
      errors.push(`Já existe a Jornada #${String(dateTaken.number).padStart(3, '0')} agendada para ${dateStr}.`);
    }
  }

  if (!Array.isArray(questions) || questions.length !== 7) {
    errors.push('Cada jornada precisa ter exatamente 7 perguntas (uma por categoria).');
    return { valid: false, errors, warnings };
  }

  const dailyOrSpecial = (existingJourneys || []).filter((j) => !j.isSub15 && !j.isThemedPack);

  // Build historical promptHash index keeping the CLOSEST date gap to `dateStr`
  const seenPrompts = new Map();
  const historicalPrompts = [];
  for (const j of dailyOrSpecial) {
    const gap = daysApartAbs(j.dateStr, dateStr);
    for (const q of j.questions || []) {
      const h = q.promptHash || computePromptHash(q.prompt);
      if (!h) continue;
      historicalPrompts.push({
        hash: h,
        prompt: q.prompt,
        number: j.number,
        dateStr: j.dateStr,
        daysApart: gap,
      });
      const existing = seenPrompts.get(h);
      if (!existing || gap < existing.daysApart) {
        seenPrompts.set(h, {
          number: j.number,
          dateStr: j.dateStr,
          prompt: q.prompt,
          daysApart: gap,
        });
      }
    }
  }

  const effectiveSuperFamilyCooldown = Math.min(cooldownDays, SUPER_FAMILY_COOLDOWN_DAYS);
  const effectivePromptCooldown = Math.max(cooldownDays, PROMPT_REUSE_COOLDOWN_DAYS);
  const effectiveFuzzyCooldown = Math.max(cooldownDays, FUZZY_SIMILARITY_COOLDOWN_DAYS);

  const cooldownMap = getTopicCooldownMap(dateStr, dailyOrSpecial, cooldownDays);
  const superFamilyMap = getSuperFamilyCooldownMap(dateStr, dailyOrSpecial, effectiveSuperFamilyCooldown);

  const localHashes = new Set();
  const localTags = new Set();
  const localFamilies = new Set();
  const localPrompts = [];
  const validKms = new Set([10, 25, 40, 55, 75, 100]);

  questions.forEach((q, idx) => {
    const num = idx + 1;
    const prompt = String(q?.prompt || '').trim();
    const hash = computePromptHash(prompt);
    const tag = inferTopicTag(q);
    const family = getTopicFamily(tag);

    if (prompt.length < 8) {
      errors.push(`Pergunta ${num}: escreva um enunciado com pelo menos 8 caracteres.`);
    } else if (localHashes.has(hash)) {
      errors.push(`Pergunta ${num} repete outra pergunta dentro desta mesma jornada.`);
    } else if (localPrompts.some((lp) => arePromptsTooSimilar(lp, prompt))) {
      errors.push(`Pergunta ${num} é muito parecida com outra pergunta desta mesma jornada.`);
    } else if (seenPrompts.has(hash)) {
      const prev = seenPrompts.get(hash);
      const fromBank = Boolean(q?.fromCuratedBank);
      if (fromBank && (prev.daysApart >= effectivePromptCooldown || allowCooldownOverride)) {
        warnings.push(
          `Pergunta ${num} (banco curado) já foi usada há ${prev.daysApart} dia(s) na Jornada #${String(prev.number).padStart(3, '0')} (${prev.dateStr}): "${prev.prompt}".`
        );
      } else if (fromBank) {
        errors.push(
          `Pergunta ${num} (banco curado) foi usada há apenas ${prev.daysApart} dia(s) na Jornada #${String(prev.number).padStart(3, '0')} (${prev.dateStr}) — cooldown mínimo de reuso: ${effectivePromptCooldown} dias.`
        );
      } else {
        errors.push(
          `Pergunta ${num} é duplicada da Jornada #${String(prev.number).padStart(3, '0')} (${prev.dateStr}): "${prev.prompt}".`
        );
      }
    } else {
      // Fuzzy duplicate check against historical prompts within FUZZY_SIMILARITY_COOLDOWN_DAYS
      const fuzzyHit = historicalPrompts
        .filter((hp) => hp.daysApart < effectiveFuzzyCooldown && arePromptsTooSimilar(hp.prompt, prompt))
        .sort((a, b) => a.daysApart - b.daysApart)[0];
      if (fuzzyHit) {
        const msg = `Pergunta ${num} é muito semelhante à da Jornada #${String(fuzzyHit.number).padStart(3, '0')} (${fuzzyHit.dateStr}, há ${fuzzyHit.daysApart} dia(s)): "${fuzzyHit.prompt}".`;
        if (allowCooldownOverride) {
          warnings.push(msg);
        } else {
          errors.push(`${msg} (Cooldown de similaridade: ${effectiveFuzzyCooldown} dias.)`);
        }
      }
    }

    if (hash) {
      localHashes.add(hash);
      localPrompts.push(prompt);
    }

    if (dateStr && !isPromptAllowedInMonth(prompt, dateStr)) {
      const msg = `Pergunta ${num} tem tema sazonal fora de época para ${dateStr}: "${prompt}".`;
      if (allowCooldownOverride) {
        warnings.push(msg);
      } else {
        errors.push(msg);
      }
    }

    if (localTags.has(tag)) {
      warnings.push(`Pergunta ${num}: tema "${TOPIC_TAG_MAP[tag]?.label || tag}" repetido na mesma jornada.`);
    } else if (localFamilies.has(family)) {
      warnings.push(`Pergunta ${num}: família temática "${family}" repetida na mesma jornada.`);
    }
    localTags.add(tag);
    localFamilies.add(family);

    if (cooldownMap[tag]) {
      const conflict = cooldownMap[tag];
      const msg = `Pergunta ${num} ("${TOPIC_TAG_MAP[tag]?.label || tag}") foi usada há ${conflict.daysApart} dia(s) na Jornada #${String(conflict.journeyNumber).padStart(3, '0')} (${conflict.dateStr}).`;
      if (allowCooldownOverride) {
        warnings.push(msg);
      } else {
        errors.push(`${msg} (Cooldown mínimo: ${cooldownDays} dias.)`);
      }
    } else if (superFamilyMap[family]) {
      const conflict = superFamilyMap[family];
      const msg = `Pergunta ${num} compartilha a família temática "${family}" com a Jornada #${String(conflict.journeyNumber).padStart(3, '0')} (${conflict.dateStr}, há ${conflict.daysApart} dia(s)).`;
      if (allowCooldownOverride) {
        warnings.push(msg);
      } else {
        errors.push(`${msg} (Cooldown mínimo da família: ${effectiveSuperFamilyCooldown} dias.)`);
      }
    }

    const ans = Array.isArray(q?.answers) ? q.answers : [];
    if (ans.length < 5) {
      errors.push(`Pergunta ${num}: adicione pelo menos 5 respostas válidas (tem ${ans.length}).`);
    } else {
      const badKm = ans.find((a) => !validKms.has(Number(a.km)));
      if (badKm) {
        errors.push(`Pergunta ${num}: distância inválida (${badKm.km} km) em "${badKm.name}". Use 10, 25, 40, 55, 75 ou 100.`);
      }
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
