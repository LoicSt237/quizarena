export interface NationAsset {
  id: string;
  name: string;
  flagUrl: string;
  crestUrl: string;
  aliases: string[];
}

export interface CompetitionAsset {
  id: string;
  name: string;
  logoUrl: string;
  aliases: string[];
}

export const NATION_ASSETS: NationAsset[] = [
  {
    id: 'france',
    name: 'France',
    flagUrl: '/assets/nations/flag_france.png',
    crestUrl: '/assets/nations/crest_france.png',
    aliases: ['france', 'équipe de france', 'les bleus'],
  },
  {
    id: 'cameroun',
    name: 'Cameroun',
    flagUrl: '/assets/nations/flag_cameroun.png',
    crestUrl: '/assets/nations/crest_cameroun.png',
    aliases: ['cameroun', 'lions indomptables', 'lionceaux indomptables'],
  },
  {
    id: 'bresil',
    name: 'Brésil',
    flagUrl: '/assets/nations/flag_bresil.png',
    crestUrl: '/assets/nations/crest_bresil.png',
    aliases: ['brésil', 'brazil', 'seleção'],
  },
  {
    id: 'argentine',
    name: 'Argentine',
    flagUrl: '/assets/nations/flag_argentine.png',
    crestUrl: '/assets/nations/crest_argentine.png',
    aliases: ['argentine', 'argentina', 'albiceleste'],
  },
  {
    id: 'uruguay',
    name: 'Uruguay',
    flagUrl: '/assets/nations/flag_uruguay.png',
    crestUrl: '/assets/nations/crest_uruguay.png',
    aliases: ['uruguay'],
  },
  {
    id: 'italie',
    name: 'Italie',
    flagUrl: '/assets/nations/flag_italie.png',
    crestUrl: '/assets/nations/crest_italie.png',
    aliases: ['italie', 'italy', 'squadra azzurra'],
  },
  {
    id: 'allemagne',
    name: 'Allemagne',
    flagUrl: '/assets/nations/flag_allemagne.png',
    crestUrl: '/assets/nations/crest_allemagne.png',
    aliases: ['allemagne', 'germany'],
  },
  {
    id: 'angleterre',
    name: 'Angleterre',
    flagUrl: '/assets/nations/flag_angleterre.png',
    crestUrl: '/assets/nations/crest_angleterre.png',
    aliases: ['angleterre', 'england'],
  },
  {
    id: 'portugal',
    name: 'Portugal',
    flagUrl: '/assets/nations/flag_portugal.png',
    crestUrl: '/assets/nations/crest_portugal.png',
    aliases: ['portugal'],
  },
  {
    id: 'pays-bas',
    name: 'Pays-Bas',
    flagUrl: '/assets/nations/flag_pays-bas.png',
    crestUrl: '/assets/nations/crest_pays-bas.png',
    aliases: ['pays-bas', 'netherlands', 'hollande'],
  },
  {
    id: 'espagne',
    name: 'Espagne',
    flagUrl: '/assets/nations/flag_espagne.png',
    crestUrl: '/assets/nations/crest_espagne.png',
    aliases: ['espagne', 'spain'],
  },
  {
    id: 'senegal',
    name: 'Sénégal',
    flagUrl: '/assets/nations/flag_senegal.png',
    crestUrl: '/assets/nations/crest_senegal.png',
    aliases: ['sénégal', 'senegal', 'lions de la téranga'],
  },
  {
    id: 'cote-divoire',
    name: 'Côte d’Ivoire',
    flagUrl: '/assets/nations/flag_cote-divoire.png',
    crestUrl: '/assets/nations/crest_cote-divoire.png',
    aliases: ['côte d’ivoire', "côte d'ivoire", 'ivory coast', 'éléphants'],
  },
  {
    id: 'egypte',
    name: 'Égypte',
    flagUrl: '/assets/nations/flag_egypte.png',
    crestUrl: '/assets/nations/crest_egypte.png',
    aliases: ['égypte', 'egypte', 'egypt', 'pharaons'],
  },
  {
    id: 'nigeria',
    name: 'Nigeria',
    flagUrl: '/assets/nations/flag_nigeria.png',
    crestUrl: '/assets/nations/crest_nigeria.png',
    aliases: ['nigeria', 'super eagles'],
  },
  {
    id: 'maroc',
    name: 'Maroc',
    flagUrl: '/assets/nations/flag_maroc.png',
    crestUrl: '/assets/nations/crest_maroc.png',
    aliases: ['maroc', 'morocco', 'lions de l’atlas'],
  },
  {
    id: 'ghana',
    name: 'Ghana',
    flagUrl: '/assets/nations/flag_ghana.png',
    crestUrl: '/assets/nations/crest_ghana.png',
    aliases: ['ghana', 'black stars'],
  },
  {
    id: 'afrique-du-sud',
    name: 'Afrique du Sud',
    flagUrl: '/assets/nations/flag_afrique-du-sud.png',
    crestUrl: '/assets/nations/crest_afrique-du-sud.png',
    aliases: ['afrique du sud', 'south africa', 'bafana bafana'],
  },
  {
    id: 'grece',
    name: 'Grèce',
    flagUrl: '/assets/nations/flag_grece.png',
    crestUrl: '/assets/nations/crest_grece.png',
    aliases: ['grèce', 'greece'],
  },
  {
    id: 'burkina-faso',
    name: 'Burkina Faso',
    flagUrl: '/assets/nations/flag_burkina-faso.png',
    crestUrl: '/assets/nations/crest_burkina-faso.png',
    aliases: ['burkina faso', 'les étalons'],
  },
  {
    id: 'mali',
    name: 'Mali',
    flagUrl: '/assets/nations/flag_mali.png',
    crestUrl: '/assets/nations/crest_mali.png',
    aliases: ['mali'],
  },
  {
    id: 'guinee',
    name: 'Guinée',
    flagUrl: '/assets/nations/flag_guinee.png',
    crestUrl: '/assets/nations/crest_guinee.png',
    aliases: ['guinée', 'guinea'],
  },
  {
    id: 'republique-tcheque',
    name: 'République tchèque',
    flagUrl: '/assets/nations/flag_republique-tcheque.png',
    crestUrl: '/assets/nations/crest_republique-tcheque.png',
    aliases: ['république tchèque', 'tchéquie'],
  },
  {
    id: 'danemark',
    name: 'Danemark',
    flagUrl: '/assets/nations/flag_danemark.png',
    crestUrl: '/assets/nations/crest_danemark.png',
    aliases: ['danemark', 'denmark'],
  },
  {
    id: 'croatie',
    name: 'Croatie',
    flagUrl: '/assets/nations/flag_croatie.png',
    crestUrl: '/assets/nations/crest_croatie.png',
    aliases: ['croatie', 'croatia'],
  },
  {
    id: 'ecosse',
    name: 'Écosse',
    flagUrl: '/assets/nations/flag_ecosse.png',
    crestUrl: '/assets/nations/crest_ecosse.png',
    aliases: ['écosse', 'scotland'],
  },
  {
    id: 'turquie',
    name: 'Turquie',
    flagUrl: '/assets/nations/flag_turquie.png',
    crestUrl: '/assets/nations/crest_turquie.png',
    aliases: ['turquie', 'turkey'],
  },
  {
    id: 'pologne',
    name: 'Pologne',
    flagUrl: '/assets/nations/flag_pologne.png',
    crestUrl: '/assets/nations/crest_pologne.png',
    aliases: ['pologne', 'poland'],
  },
  {
    id: 'suede',
    name: 'Suède',
    flagUrl: '/assets/nations/flag_suede.png',
    crestUrl: '/assets/nations/crest_suede.png',
    aliases: ['suède', 'sweden'],
  },
  {
    id: 'colombie',
    name: 'Colombie',
    flagUrl: '/assets/nations/flag_colombie.png',
    crestUrl: '/assets/nations/crest_colombie.png',
    aliases: ['colombie', 'colombia'],
  },
  {
    id: 'paraguay',
    name: 'Paraguay',
    flagUrl: '/assets/nations/flag_paraguay.png',
    crestUrl: '/assets/nations/crest_paraguay.png',
    aliases: ['paraguay'],
  },
  {
    id: 'usa',
    name: 'États-Unis',
    flagUrl: '/assets/nations/flag_usa.png',
    crestUrl: '/assets/nations/crest_usa.png',
    aliases: ['états-unis', 'usa'],
  },
  {
    id: 'coree-du-sud',
    name: 'Corée du Sud',
    flagUrl: '/assets/nations/flag_coree-du-sud.png',
    crestUrl: '/assets/nations/crest_coree-du-sud.png',
    aliases: ['corée du sud'],
  },
];

export const COMPETITION_ASSETS: CompetitionAsset[] = [
  {
    id: 'coupe-du-monde',
    name: 'Coupe du monde FIFA',
    logoUrl: '/assets/competitions/coupe-du-monde.png',
    aliases: ['coupe du monde', 'mondial'],
  },
  {
    id: 'uefa-ucl',
    name: 'Ligue des champions UEFA',
    logoUrl: '/assets/competitions/uefa-ucl.png',
    aliases: ['ligue des champions', 'ucl', 'c1 européenne'],
  },
  {
    id: 'caf-can',
    name: 'CAF & CAN',
    logoUrl: '/assets/competitions/caf-can.png',
    aliases: ['caf', 'c1 africaine', 'can ', 'coupe d’afrique'],
  },
  {
    id: 'uefa-euro',
    name: 'Championnat d’Europe UEFA',
    logoUrl: '/assets/competitions/uefa-euro.png',
    aliases: ['euro ', 'finale d’euro'],
  },
  {
    id: 'copa-america',
    name: 'Copa América / CONMEBOL',
    logoUrl: '/assets/competitions/copa-america.png',
    aliases: ['copa américa', 'conmebol'],
  },
  {
    id: 'fifa',
    name: 'FIFA',
    logoUrl: '/assets/competitions/fifa.png',
    aliases: ['fifa'],
  },
];

export function findNationAsset(text: string): NationAsset | null {
  if (!text) return null;
  const lower = text.toLowerCase();
  for (const n of NATION_ASSETS) {
    if (lower === n.name.toLowerCase()) return n;
  }
  for (const n of NATION_ASSETS) {
    for (const alias of n.aliases) {
      if (lower.includes(alias)) return n;
    }
  }
  return null;
}

export function findCompetitionAsset(text: string): CompetitionAsset | null {
  if (!text) return null;
  const lower = text.toLowerCase();
  for (const comp of COMPETITION_ASSETS) {
    for (const alias of comp.aliases) {
      if (lower.includes(alias)) return comp;
    }
  }
  return null;
}
