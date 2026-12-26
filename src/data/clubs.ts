export interface ClubAsset {
  id: string;
  name: string;
  logoUrl: string;
  aliases: string[];
}

export const CLUB_ASSETS: ClubAsset[] = [
  { id: 'real-madrid', name: 'Real Madrid', logoUrl: '/assets/clubs/real-madrid.png', aliases: ['real madrid'] },
  { id: 'barcelona', name: 'FC Barcelone', logoUrl: '/assets/clubs/barcelona.png', aliases: ['fc barcelone', 'barça', 'barca', 'barcelona'] },
  { id: 'psg', name: 'Paris Saint-Germain', logoUrl: '/assets/clubs/psg.png', aliases: ['paris saint-germain', 'psg'] },
  { id: 'om', name: 'Olympique de Marseille', logoUrl: '/assets/clubs/om.png', aliases: ['olympique de marseille', 'marseille'] },
  { id: 'arsenal', name: 'Arsenal', logoUrl: '/assets/clubs/arsenal.png', aliases: ['arsenal'] },
  { id: 'man-city', name: 'Manchester City', logoUrl: '/assets/clubs/man-city.png', aliases: ['manchester city'] },
  { id: 'liverpool', name: 'Liverpool', logoUrl: '/assets/clubs/liverpool.png', aliases: ['liverpool'] },
  { id: 'bayern', name: 'Bayern Munich', logoUrl: '/assets/clubs/bayern.png', aliases: ['bayern munich', 'bayern'] },
  { id: 'ac-milan', name: 'AC Milan', logoUrl: '/assets/clubs/ac-milan.png', aliases: ['ac milan'] },
  { id: 'inter-milan', name: 'Inter Milan', logoUrl: '/assets/clubs/inter-milan.png', aliases: ['inter milan'] },
  { id: 'juventus', name: 'Juventus', logoUrl: '/assets/clubs/juventus.png', aliases: ['juventus'] },
  { id: 'atletico', name: 'Atlético de Madrid', logoUrl: '/assets/clubs/atletico.png', aliases: ['atlético de madrid', 'atlético madrid', 'atletico madrid'] },
  { id: 'dortmund', name: 'Borussia Dortmund', logoUrl: '/assets/clubs/dortmund.png', aliases: ['borussia dortmund', 'dortmund'] },
  { id: 'leverkusen', name: 'Bayer Leverkusen', logoUrl: '/assets/clubs/leverkusen.png', aliases: ['bayer leverkusen', 'leverkusen'] },
  { id: 'man-utd', name: 'Manchester United', logoUrl: '/assets/clubs/man-utd.png', aliases: ['manchester united'] },
  { id: 'chelsea', name: 'Chelsea', logoUrl: '/assets/clubs/chelsea.png', aliases: ['chelsea'] },
  { id: 'tottenham', name: 'Tottenham', logoUrl: '/assets/clubs/tottenham.png', aliases: ['tottenham'] },
  { id: 'west-ham', name: 'West Ham', logoUrl: '/assets/clubs/west-ham.png', aliases: ['west ham'] },
  { id: 'leicester', name: 'Leicester City', logoUrl: '/assets/clubs/leicester.png', aliases: ['leicester city', 'leicester'] },
  { id: 'as-roma', name: 'AS Roma', logoUrl: '/assets/clubs/as-roma.png', aliases: ['as roma'] },
  { id: 'lazio', name: 'Lazio Rome', logoUrl: '/assets/clubs/lazio.png', aliases: ['lazio rome', 'lazio'] },
  { id: 'napoli', name: 'SSC Naples', logoUrl: '/assets/clubs/napoli.png', aliases: ['ssc naples', 'naples', 'napoli'] },
  { id: 'atalanta', name: 'Atalanta', logoUrl: '/assets/clubs/atalanta.png', aliases: ['atalanta'] },
  { id: 'everton', name: 'Everton', logoUrl: '/assets/clubs/everton.png', aliases: ['everton'] },
  { id: 'sevilla', name: 'Séville FC', logoUrl: '/assets/clubs/sevilla.png', aliases: ['séville fc', 'sevilla'] },
  { id: 'lyon', name: 'Olympique Lyonnais', logoUrl: '/assets/clubs/lyon.png', aliases: ['olympique lyonnais'] },
  { id: 'asse', name: 'AS Saint-Étienne', logoUrl: '/assets/clubs/asse.png', aliases: ['as saint-étienne', 'saint-étienne'] },
  { id: 'lens', name: 'RC Lens', logoUrl: '/assets/clubs/lens.png', aliases: ['rc lens'] },
  { id: 'monaco', name: 'AS Monaco', logoUrl: '/assets/clubs/monaco.png', aliases: ['as monaco'] },
  { id: 'reims', name: 'Stade de Reims', logoUrl: '/assets/clubs/reims.png', aliases: ['stade de reims'] },
  { id: 'ajax', name: 'Ajax Amsterdam', logoUrl: '/assets/clubs/ajax.png', aliases: ['ajax'] },
  { id: 'celtic', name: 'Celtic FC', logoUrl: '/assets/clubs/celtic.png', aliases: ['celtic fc', 'celtic'] },
  { id: 'rangers', name: 'Rangers FC', logoUrl: '/assets/clubs/rangers.png', aliases: ['rangers fc'] },
  { id: 'sporting', name: 'Sporting CP', logoUrl: '/assets/clubs/sporting.png', aliases: ['sporting cp'] },
  { id: 'rb-leipzig', name: 'RB Leipzig', logoUrl: '/assets/clubs/rb-leipzig.png', aliases: ['rb leipzig'] },
  { id: 'stuttgart', name: 'VfB Stuttgart', logoUrl: '/assets/clubs/stuttgart.png', aliases: ['vfb stuttgart'] },
  { id: 'santos', name: 'Santos FC', logoUrl: '/assets/clubs/santos.png', aliases: ['santos'] },
  { id: 'sao-paulo', name: 'São Paulo FC', logoUrl: '/assets/clubs/sao-paulo.png', aliases: ['são paulo fc', 'sao paulo'] },
  { id: 'al-nassr', name: 'Al-Nassr', logoUrl: '/assets/clubs/al-nassr.png', aliases: ['al-nassr'] },
  { id: 'inter-miami', name: 'Inter Miami', logoUrl: '/assets/clubs/inter-miami.png', aliases: ['inter miami'] },
  { id: 'al-ahly', name: 'Al Ahly SC', logoUrl: '/assets/clubs/al-ahly.png', aliases: ['al ahly sc', 'al ahly'] },
  { id: 'zamalek', name: 'Zamalek SC', logoUrl: '/assets/clubs/zamalek.png', aliases: ['zamalek'] },
  { id: 'esperance', name: 'Espérance de Tunis', logoUrl: '/assets/clubs/esperance.png', aliases: ['espérance de tunis'] },
  { id: 'tp-mazembe', name: 'TP Mazembe', logoUrl: '/assets/clubs/tp-mazembe.png', aliases: ['tp mazembe'] },
  { id: 'raja', name: 'Raja Casablanca', logoUrl: '/assets/clubs/raja.png', aliases: ['raja casablanca'] },
  { id: 'wydad', name: 'Wydad AC', logoUrl: '/assets/clubs/wydad.png', aliases: ['wydad ac'] },
  { id: 'canon-yaounde', name: 'Canon Yaoundé', logoUrl: '/assets/clubs/canon-yaounde.png', aliases: ['canon yaoundé', 'canon sportif de yaoundé'] },
  { id: 'coton-sport', name: 'Coton Sport Garoua', logoUrl: '/assets/clubs/coton-sport.png', aliases: ['coton sport garoua', 'coton sport'] },
  { id: 'tonnerre', name: 'Tonnerre Yaoundé', logoUrl: '/assets/clubs/tonnerre.png', aliases: ['tonnerre yaoundé'] },
  { id: 'union-douala', name: 'Union Douala', logoUrl: '/assets/clubs/union-douala.png', aliases: ['union douala'] },
  { id: 'dynamo-moscow', name: 'Dynamo Moscou', logoUrl: '/assets/clubs/dynamo-moscow.png', aliases: ['dynamo moscou'] },
  { id: 'as-vita', name: 'AS Vita Club', logoUrl: '/assets/clubs/as-vita.png', aliases: ['as vita club'] },
  { id: 'far-rabat', name: 'FAR Rabat', logoUrl: '/assets/clubs/far-rabat.png', aliases: ['far rabat'] },
];

export function findClubAsset(text: string): ClubAsset | null {
  if (!text) return null;
  const lower = text.toLowerCase();
  for (const club of CLUB_ASSETS) {
    if (lower === club.name.toLowerCase()) return club;
  }
  for (const club of CLUB_ASSETS) {
    for (const alias of club.aliases) {
      if (lower.includes(alias)) {
        return club;
      }
    }
  }
  return null;
}

export function getClubLogoUrl(clubName: string): string | undefined {
  return findClubAsset(clubName)?.logoUrl;
}
