// Maps Portuguese/English country names (as stored in Book.country) to ISO alpha-2 codes.
// The countries.geojson uses ISO codes, so this bridges the two.
// Ported from tools/country_map.py.

export const COUNTRY_NAME_TO_ISO: Record<string, string> = {
  // Americas
  'Brasil': 'BR', 'Brazil': 'BR',
  'Estados Unidos': 'US', 'United States': 'US', 'United States of America': 'US',
  'Canada': 'CA', 'Canadá': 'CA',
  'Argentina': 'AR', 'Chile': 'CL',
  'Colômbia': 'CO', 'Colombia': 'CO',
  'México': 'MX', 'Mexico': 'MX',
  'Peru': 'PE', 'Venezuela': 'VE',
  'Equador': 'EC', 'Ecuador': 'EC',
  'Bolívia': 'BO', 'Bolivia': 'BO',
  'Paraguai': 'PY', 'Paraguay': 'PY',
  'Uruguai': 'UY', 'Uruguay': 'UY',
  'Cuba': 'CU', 'Jamaica': 'JM', 'Haiti': 'HT',

  // Europe
  'Portugal': 'PT',
  'Espanha': 'ES', 'Spain': 'ES',
  'França': 'FR', 'France': 'FR',
  'Alemanha': 'DE', 'Germany': 'DE',
  'Itália': 'IT', 'Italy': 'IT', 'Rome': 'IT',
  'Reino Unido': 'GB', 'United Kingdom': 'GB', 'Inglaterra': 'GB', 'England': 'GB',
  'Irlanda': 'IE', 'Ireland': 'IE',
  'Holanda': 'NL', 'Países Baixos': 'NL', 'Netherlands': 'NL',
  'Bélgica': 'BE', 'Belgium': 'BE',
  'Suíça': 'CH', 'Switzerland': 'CH',
  'Áustria': 'AT', 'Austria': 'AT',
  'Suécia': 'SE', 'Sweden': 'SE',
  'Noruega': 'NO', 'Norway': 'NO',
  'Dinamarca': 'DK', 'Denmark': 'DK',
  'Finlândia': 'FI', 'Finland': 'FI',
  'Islândia': 'IS', 'Iceland': 'IS',
  'Polônia': 'PL', 'Poland': 'PL',
  'República Tcheca': 'CZ', 'Czech Republic': 'CZ', 'Czechia': 'CZ',
  'Hungria': 'HU', 'Hungary': 'HU',
  'Romênia': 'RO', 'Romania': 'RO',
  'Bulgária': 'BG', 'Bulgaria': 'BG',
  'Grécia': 'GR', 'Greece': 'GR',
  'Rússia': 'RU', 'Russia': 'RU',
  'Ucrânia': 'UA', 'Ukraine': 'UA',
  'Sérvia': 'RS', 'Serbia': 'RS',
  'Croácia': 'HR', 'Croatia': 'HR',

  // Asia
  'Japão': 'JP', 'Japan': 'JP',
  'China': 'CN',
  'Índia': 'IN', 'India': 'IN',
  'Coreia do Sul': 'KR', 'South Korea': 'KR',
  'Coreia do Norte': 'KP', 'North Korea': 'KP',
  'Indonésia': 'ID', 'Indonesia': 'ID',
  'Tailândia': 'TH', 'Thailand': 'TH',
  'Vietnã': 'VN', 'Vietnam': 'VN',
  'Filipinas': 'PH', 'Philippines': 'PH',
  'Malásia': 'MY', 'Malaysia': 'MY',
  'Singapura': 'SG', 'Singapore': 'SG',
  'Israel': 'IL',
  'Turquia': 'TR', 'Turkey': 'TR',
  'Irã': 'IR', 'Iran': 'IR',
  'Iraque': 'IQ', 'Iraq': 'IQ',
  'Arábia Saudita': 'SA', 'Saudi Arabia': 'SA',
  'Paquistão': 'PK', 'Pakistan': 'PK',
  'Bangladesh': 'BD',
  'Afeganistão': 'AF', 'Afghanistan': 'AF',

  // Africa
  'Algeria': 'DZ', 'Argélia': 'DZ',
  'África do Sul': 'ZA', 'South Africa': 'ZA',
  'Nigéria': 'NG', 'Nigeria': 'NG',
  'Egito': 'EG', 'Egypt': 'EG',
  'Quênia': 'KE', 'Kenya': 'KE',
  'Etiópia': 'ET', 'Ethiopia': 'ET',
  'Gana': 'GH', 'Ghana': 'GH',
  'Marrocos': 'MA', 'Morocco': 'MA',
  'Tanzânia': 'TZ', 'Tanzania': 'TZ',
  'Angola': 'AO',
  'Moçambique': 'MZ', 'Mozambique': 'MZ',
  'Senegal': 'SN',
  'Camarões': 'CM', 'Cameroon': 'CM',
  'Zimbábue': 'ZW', 'Zimbabwe': 'ZW',
  'Zâmbia': 'ZM', 'Zambia': 'ZM',
  'São Tomé e Príncipe': 'ST', 'São Tomé and Príncipe': 'ST',
  'Congo': 'CG', 'República do Congo': 'CG', 'Republic of the Congo': 'CG', 'Congo-Brazzaville': 'CG',
  'República Democrática do Congo': 'CD', 'Democratic Republic of the Congo': 'CD',
  'Congo-Kinshasa': 'CD', 'RDC': 'CD', 'DRC': 'CD',

  // Oceania
  'Austrália': 'AU', 'Australia': 'AU',
  'Nova Zelândia': 'NZ', 'New Zealand': 'NZ',
};

export function isoForCountry(name: string): string | null {
  return COUNTRY_NAME_TO_ISO[name.trim()] ?? null;
}
