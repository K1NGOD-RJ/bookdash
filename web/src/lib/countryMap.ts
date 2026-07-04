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

// Comprehensive pt-BR country list with ISO alpha-2 codes (matches
// countries.geojson "ISO3166-1-Alpha-2"). Source of truth for the País dropdown;
// also merged into COUNTRY_NAME_TO_ISO below so every country colors the map.
export const WORLD_COUNTRIES: [string, string][] = [
  ['Afeganistão', 'AF'], ['África do Sul', 'ZA'], ['Albânia', 'AL'], ['Alemanha', 'DE'], ['Andorra', 'AD'],
  ['Angola', 'AO'], ['Antígua e Barbuda', 'AG'], ['Arábia Saudita', 'SA'], ['Argélia', 'DZ'], ['Argentina', 'AR'],
  ['Armênia', 'AM'], ['Austrália', 'AU'], ['Áustria', 'AT'], ['Azerbaijão', 'AZ'], ['Bahamas', 'BS'],
  ['Bahrein', 'BH'], ['Bangladesh', 'BD'], ['Barbados', 'BB'], ['Bélgica', 'BE'], ['Belize', 'BZ'],
  ['Benin', 'BJ'], ['Bielorrússia', 'BY'], ['Bolívia', 'BO'], ['Bósnia e Herzegovina', 'BA'], ['Botsuana', 'BW'],
  ['Brasil', 'BR'], ['Brunei', 'BN'], ['Bulgária', 'BG'], ['Burkina Faso', 'BF'], ['Burundi', 'BI'],
  ['Butão', 'BT'], ['Cabo Verde', 'CV'], ['Camarões', 'CM'], ['Camboja', 'KH'], ['Canadá', 'CA'],
  ['Catar', 'QA'], ['Cazaquistão', 'KZ'], ['Chade', 'TD'], ['Chile', 'CL'], ['China', 'CN'],
  ['Chipre', 'CY'], ['Colômbia', 'CO'], ['Comores', 'KM'], ['Congo', 'CG'], ['Coreia do Norte', 'KP'],
  ['Coreia do Sul', 'KR'], ['Costa do Marfim', 'CI'], ['Costa Rica', 'CR'], ['Croácia', 'HR'], ['Cuba', 'CU'],
  ['Dinamarca', 'DK'], ['Djibuti', 'DJ'], ['Dominica', 'DM'], ['Egito', 'EG'], ['El Salvador', 'SV'],
  ['Emirados Árabes Unidos', 'AE'], ['Equador', 'EC'], ['Eritreia', 'ER'], ['Eslováquia', 'SK'], ['Eslovênia', 'SI'],
  ['Espanha', 'ES'], ['Estados Unidos', 'US'], ['Estônia', 'EE'], ['Eswatini', 'SZ'], ['Etiópia', 'ET'],
  ['Fiji', 'FJ'], ['Filipinas', 'PH'], ['Finlândia', 'FI'], ['França', 'FR'], ['Gabão', 'GA'],
  ['Gâmbia', 'GM'], ['Gana', 'GH'], ['Geórgia', 'GE'], ['Granada', 'GD'], ['Grécia', 'GR'],
  ['Guatemala', 'GT'], ['Guiana', 'GY'], ['Guiné', 'GN'], ['Guiné-Bissau', 'GW'], ['Guiné Equatorial', 'GQ'],
  ['Haiti', 'HT'], ['Honduras', 'HN'], ['Hungria', 'HU'], ['Iêmen', 'YE'], ['Ilhas Marshall', 'MH'],
  ['Ilhas Salomão', 'SB'], ['Índia', 'IN'], ['Indonésia', 'ID'], ['Irã', 'IR'], ['Iraque', 'IQ'],
  ['Irlanda', 'IE'], ['Islândia', 'IS'], ['Israel', 'IL'], ['Itália', 'IT'], ['Jamaica', 'JM'],
  ['Japão', 'JP'], ['Jordânia', 'JO'], ['Kiribati', 'KI'], ['Kuwait', 'KW'], ['Laos', 'LA'],
  ['Lesoto', 'LS'], ['Letônia', 'LV'], ['Líbano', 'LB'], ['Libéria', 'LR'], ['Líbia', 'LY'],
  ['Liechtenstein', 'LI'], ['Lituânia', 'LT'], ['Luxemburgo', 'LU'], ['Macedônia do Norte', 'MK'], ['Madagascar', 'MG'],
  ['Malásia', 'MY'], ['Malaui', 'MW'], ['Maldivas', 'MV'], ['Mali', 'ML'], ['Malta', 'MT'],
  ['Marrocos', 'MA'], ['Maurício', 'MU'], ['Mauritânia', 'MR'], ['México', 'MX'], ['Mianmar', 'MM'],
  ['Micronésia', 'FM'], ['Moçambique', 'MZ'], ['Moldávia', 'MD'], ['Mônaco', 'MC'], ['Mongólia', 'MN'],
  ['Montenegro', 'ME'], ['Namíbia', 'NA'], ['Nauru', 'NR'], ['Nepal', 'NP'], ['Nicarágua', 'NI'],
  ['Níger', 'NE'], ['Nigéria', 'NG'], ['Noruega', 'NO'], ['Nova Zelândia', 'NZ'], ['Omã', 'OM'],
  ['Países Baixos', 'NL'], ['Palau', 'PW'], ['Palestina', 'PS'], ['Panamá', 'PA'], ['Papua-Nova Guiné', 'PG'],
  ['Paquistão', 'PK'], ['Paraguai', 'PY'], ['Peru', 'PE'], ['Polônia', 'PL'], ['Portugal', 'PT'],
  ['Quênia', 'KE'], ['Quirguistão', 'KG'], ['Reino Unido', 'GB'], ['República Centro-Africana', 'CF'], ['República Democrática do Congo', 'CD'],
  ['República Dominicana', 'DO'], ['República Tcheca', 'CZ'], ['Romênia', 'RO'], ['Ruanda', 'RW'], ['Rússia', 'RU'],
  ['Samoa', 'WS'], ['San Marino', 'SM'], ['Santa Lúcia', 'LC'], ['São Cristóvão e Neves', 'KN'], ['São Tomé e Príncipe', 'ST'],
  ['São Vicente e Granadinas', 'VC'], ['Senegal', 'SN'], ['Serra Leoa', 'SL'], ['Sérvia', 'RS'], ['Seychelles', 'SC'],
  ['Singapura', 'SG'], ['Síria', 'SY'], ['Somália', 'SO'], ['Sri Lanka', 'LK'], ['Sudão', 'SD'],
  ['Sudão do Sul', 'SS'], ['Suécia', 'SE'], ['Suíça', 'CH'], ['Suriname', 'SR'], ['Tailândia', 'TH'],
  ['Taiwan', 'TW'], ['Tajiquistão', 'TJ'], ['Tanzânia', 'TZ'], ['Timor-Leste', 'TL'], ['Togo', 'TG'],
  ['Tonga', 'TO'], ['Trinidad e Tobago', 'TT'], ['Tunísia', 'TN'], ['Turcomenistão', 'TM'], ['Turquia', 'TR'],
  ['Tuvalu', 'TV'], ['Ucrânia', 'UA'], ['Uganda', 'UG'], ['Uruguai', 'UY'], ['Uzbequistão', 'UZ'],
  ['Vanuatu', 'VU'], ['Vaticano', 'VA'], ['Venezuela', 'VE'], ['Vietnã', 'VN'], ['Zâmbia', 'ZM'],
  ['Zimbábue', 'ZW'],
];

// Merge the comprehensive list into the alias map so isoForCountry resolves them
// (existing aliases like "Brazil"/"Holanda" are kept for matching imported data).
for (const [name, iso] of WORLD_COUNTRIES) {
  if (!(name in COUNTRY_NAME_TO_ISO)) COUNTRY_NAME_TO_ISO[name] = iso;
}

export function isoForCountry(name: string): string | null {
  return COUNTRY_NAME_TO_ISO[name.trim()] ?? null;
}

/** Country names for the País dropdown, sorted pt-BR. */
export const COUNTRIES: string[] = WORLD_COUNTRIES.map(([name]) => name).sort((a, b) =>
  a.localeCompare(b, 'pt-BR'),
);
