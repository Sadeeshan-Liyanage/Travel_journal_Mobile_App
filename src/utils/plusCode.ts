const ALPHABET = '23456789CFGHJMPQRVWX';
const ENCODING_BASE = 20;
const PAIR_CODE_LENGTH = 10;
const GRID_CODE_LENGTH = 5;
const GRID_COLUMNS = 4;
const GRID_ROWS = 5;
const SEPARATOR_POSITION = 8;

const PAIR_PRECISION = ENCODING_BASE ** 3; 
const FINAL_LAT_PRECISION = PAIR_PRECISION * GRID_ROWS ** GRID_CODE_LENGTH;
const FINAL_LNG_PRECISION = PAIR_PRECISION * GRID_COLUMNS ** GRID_CODE_LENGTH;



export function encodePlusCode(latitude: number, longitude: number, codeLength = 11): string {
  const lat = Math.min(90, Math.max(-90, latitude));
  let lng = longitude;
  while (lng < -180) lng += 360;
  while (lng >= 180) lng -= 360;

  let latVal = Math.floor(Math.round((lat + 90) * FINAL_LAT_PRECISION * 1e6) / 1e6);
  let lngVal = Math.floor(Math.round((lng + 180) * FINAL_LNG_PRECISION * 1e6) / 1e6);

  latVal = Math.min(latVal, 180 * FINAL_LAT_PRECISION - 1);

  let code = '';
  for (let i = 0; i < GRID_CODE_LENGTH; i++) {
    const latDigit = latVal % GRID_ROWS;
    const lngDigit = lngVal % GRID_COLUMNS;
    code = ALPHABET.charAt(latDigit * GRID_COLUMNS + lngDigit) + code;
    latVal = Math.floor(latVal / GRID_ROWS);
    lngVal = Math.floor(lngVal / GRID_COLUMNS);
  }
  for (let i = 0; i < PAIR_CODE_LENGTH / 2; i++) {
    code = ALPHABET.charAt(lngVal % ENCODING_BASE) + code;
    code = ALPHABET.charAt(latVal % ENCODING_BASE) + code;
    latVal = Math.floor(latVal / ENCODING_BASE);
    lngVal = Math.floor(lngVal / ENCODING_BASE);
  }

  code = `${code.slice(0, SEPARATOR_POSITION)}+${code.slice(SEPARATOR_POSITION)}`;
  return code.slice(0, Math.max(codeLength, SEPARATOR_POSITION) + 1);
}


export function shortPlusCode(latitude: number, longitude: number): string {
  return encodePlusCode(latitude, longitude, 11).slice(4);
}


