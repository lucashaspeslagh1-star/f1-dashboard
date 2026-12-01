/**
 * Maps country names and nationalities (as written by the API) to
 * ISO country codes, so we can show flag images from flagcdn.com.
 */

const COUNTRY_CODES: Record<string, string> = {
  Argentina: 'ar', Australia: 'au', Austria: 'at', Azerbaijan: 'az', Bahrain: 'bh',
  Belgium: 'be', Brazil: 'br', Canada: 'ca', China: 'cn', France: 'fr', Germany: 'de',
  Hungary: 'hu', India: 'in', Italy: 'it', Japan: 'jp', Korea: 'kr', Malaysia: 'my',
  Mexico: 'mx', Monaco: 'mc', Morocco: 'ma', Netherlands: 'nl', Portugal: 'pt',
  Qatar: 'qa', Russia: 'ru', 'Saudi Arabia': 'sa', Singapore: 'sg', 'South Africa': 'za',
  Spain: 'es', Sweden: 'se', Switzerland: 'ch', Turkey: 'tr', UAE: 'ae',
  'United Arab Emirates': 'ae', UK: 'gb', 'United Kingdom': 'gb', USA: 'us',
  'United States': 'us', Vietnam: 'vn', Thailand: 'th',
}

const NATIONALITY_CODES: Record<string, string> = {
  American: 'us', Argentine: 'ar', Argentinian: 'ar', Australian: 'au', Austrian: 'at',
  Belgian: 'be', Brazilian: 'br', British: 'gb', Canadian: 'ca', Chilean: 'cl',
  Chinese: 'cn', Colombian: 'co', Czech: 'cz', Danish: 'dk', Dutch: 'nl', Estonian: 'ee',
  Finnish: 'fi', French: 'fr', German: 'de', Hungarian: 'hu', Indian: 'in',
  Indonesian: 'id', Irish: 'ie', Italian: 'it', Japanese: 'jp', Malaysian: 'my',
  Mexican: 'mx', Monegasque: 'mc', 'New Zealander': 'nz', Polish: 'pl', Portuguese: 'pt',
  Russian: 'ru', 'South African': 'za', Spanish: 'es', Swedish: 'se', Swiss: 'ch',
  Thai: 'th', Uruguayan: 'uy', Venezuelan: 've',
}

export const countryCode = (country: string) => COUNTRY_CODES[country] ?? null
export const nationalityCode = (nationality: string) => NATIONALITY_CODES[nationality] ?? null
export const flagUrl = (code: string) => `https://flagcdn.com/${code}.svg`
