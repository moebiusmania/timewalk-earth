/** Strati di terreno: nome interno → scan CC0 di origine. */
export const LAYER_SOURCES: Record<string, string> = {
  crosta: 'acg:Lava001',
  lava4: 'acg:Lava004',
  scorie: 'ph:low_tide_rocks',
  basalto: 'ph:dark_rock_02',
  sabbia: 'ph:damp_sand',
  ciottoli: 'ph:ganges_river_pebbles',
  ferro: 'ph:rock_face_03',
  tappeto: 'ph:coral_mud_01',
  neve: 'acg:Snow010A',
  detrito: 'ph:red_laterite_soil_stones',
  arenaria: 'ph:cliff_side',
  ghiaccio: 'acg:Ice003',
  sottobosco: 'ph:forrest_ground_01',
};

/** Massi fotogrammetrici Poly Haven. */
export const ROCK_SOURCES = [
  'boulder_01', 'rock_07', 'rock_09', 'moon_rock_01', 'moon_rock_03', 'moon_rock_05', 'moon_rock_06',
  'namaqualand_boulder_02', 'namaqualand_boulder_03', 'namaqualand_boulder_04', 'namaqualand_boulder_05',
  'namaqualand_boulder_06', 'namaqualand_cliff_02', 'rock_face_01',
];
