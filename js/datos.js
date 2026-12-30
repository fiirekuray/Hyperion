'use strict';
/* ════════════════════════════════════════════════════════════════
   DATOS EDITABLES · CARTAS, SOBRES, LIGAS
   ════════════════════════════════════════════════════════════════ */

const RAREZAS = {
  comun:      { label:'Común',      nivel:1, color:'#c98a4b' },
  rara:       { label:'Rara',       nivel:2, color:'#c7d2e0' },
  epica:      { label:'Épica',      nivel:3, color:'#f6c445' },
  legendaria: { label:'Legendaria', nivel:4, color:'#ffe08a' },
  titan:      { label:'Titán',      nivel:5, color:'#a855f7' }
};
const ORDEN_RAREZA = ['comun','rara','epica','legendaria','titan'];

/* Icono (emoji) por clase de personaje */
const CLASES_ICONO = {
  'GUERRERO':'⚔️','DRUIDA':'🌿','ARQUERO':'🏹','ARQUERA':'🏹','BARDO':'🎼','BARDA':'🎼',
  'MAGO':'🔮','MAGA':'🔮','BRUTO':'🪓','SANADORA':'✨','SANADOR':'✨','LADRÓN':'🗡️','LADRONA':'🗡️',
  'HECHICERA':'🔥','HECHICERO':'🔥','NECROMANTE':'💀','PALADÍN':'🛡️','INVOCADORA':'🐉',
  'MONJE':'👊','ASESINA':'🌙','ASESINO':'🌙','TITÁN':'☀️'
};

/* CARTAS: añade las tuyas copiando una línea.
   st = stats: FUE fuerza · AGI agilidad · MAG magia · DEF defensa · VIT vitalidad · SOR suerte */
const CARTAS = [
/* ——— SET DORADO · CARTAS CON IMAGEN FINAL ——— */
  { nom:'Alina Becker', val:99, ovr:99, img:'imagenes/cartas/set dorado/Alina-set-dorado.jpg', estilo:'dorado', personaje:'Alina Becker', jugador:'Hannah Becker', equipo:'River Plate', pais:'Rusia', nacion:'Argentina' },
  { nom:'Pinkchyu', val:99, ovr:99, img:'imagenes/cartas/set dorado/Pinkchyu-set-dorado.jpg', estilo:'dorado', personaje:'Pinkchyu', jugador:'Fiire', equipo:'Real Madrid', pais:'Estados Unidos', nacion:'El Salvador' },
  { nom:'Sweetie Fox', val:95, ovr:95, img:'imagenes/cartas/set dorado/Sweetie-fox-set-dorado.jpg', estilo:'dorado', personaje:'Sweetie Fox', jugador:'Loore', equipo:'América de Cali', pais:'Rusia', nacion:'Colombia' },
  { nom:'Waifumiia', val:96, ovr:96, img:'imagenes/cartas/set dorado/Waifumiia-set-dorado.jpg', estilo:'dorado', personaje:'Waifumiia', jugador:'Syd', equipo:'Real Madrid', pais:'Estados Unidos', nacion:'España' },
  { nom:'Hannapunzel', val:97, ovr:97, img:'imagenes/cartas/set dorado/hannapunzel-set-dorado.jpg', estilo:'dorado', personaje:'Hannapunzel', jugador:'Fiire', equipo:'AC Milan', pais:'México', nacion:'El Salvador' },
  { nom:'Ms Fiiire', val:95, ovr:95, img:'imagenes/cartas/set dorado/msfiiire-set-dorado.jpg', estilo:'dorado', personaje:'Ms Fiiire', jugador:'Fiire', equipo:'LA Galaxy', pais:'Estados Unidos', nacion:'El Salvador' },
  { nom:'Vixenp', val:96, ovr:96, img:'imagenes/cartas/set dorado/Vixenp-set-dorado.jpg', estilo:'dorado', personaje:'Vixenp', jugador:'us3rna3', equipo:'Manchester City', pais:'Rusia', nacion:'Perú' },
  { nom:'Hannahowo', val:98, ovr:98, img:'imagenes/cartas/set dorado/Hannahowo-set-dorado.jpg', estilo:'dorado', personaje:'Hannahowo', jugador:'Hannah Becker', equipo:'Arsenal', pais:'Estados Unidos', nacion:'Argentina' },
  { nom:'Alice Delish', val:97, ovr:97, img:'imagenes/cartas/set dorado/Alice-delish-set-dorado.jpg', estilo:'dorado', personaje:'Alice Delish', jugador:'Loore', equipo:'FC Barcelona', pais:'Rusia', nacion:'Colombia' },
  { nom:'Lilmilk', val:95, ovr:95, img:'imagenes/cartas/set dorado/Lilmilk-set-dorado.jpg', estilo:'dorado', personaje:'Lilmilk', jugador:'Ana Pedretti', equipo:'Pumas', pais:'Argentina', nacion:'México' },
  { nom:'Aitana', val:100, ovr:100, img:'imagenes/cartas/set dorado/Aitana-set-dorado.jpg', estilo:'dorado', personaje:'Aitana', jugador:'Syd', equipo:'Real Madrid', pais:'España', nacion:'España' },
  { nom:'Emarbb', val:97, ovr:97, img:'imagenes/cartas/set dorado/Emarbb-set-dorado.jpg', estilo:'dorado', personaje:'Emarbb', jugador:'Lalegendariaema', equipo:'Colo-Colo', pais:'Estados Unidos', nacion:'Chile' },
  { nom:'Vampiresa Doll', val:96, ovr:96, img:'imagenes/cartas/set dorado/Vampiresa-Doll-set-dorado.jpg', estilo:'dorado', personaje:'Vampiresa Doll', jugador:'Vaquita Leshera', equipo:'Santos', pais:'Brasil', nacion:'Brasil' },
  { nom:'Puppiwi', val:98, ovr:98, img:'imagenes/cartas/set dorado/Puppiwi-set-dorado.jpg', estilo:'dorado', personaje:'Puppiwi', jugador:'Winnie', equipo:'Deportivo La Coruña', pais:'Estados Unidos', nacion:'España' }
];

/* SOBRES: un sobre por set. Sin rareza ni precio. */
const SOBRES = [
  { id:'dorado', nombre:'Sobre Dorado', numCartas:5, icono:'sun', c1:'#f6c445', c2:'#8a5a0b', rango:'SET DORADO', desc:'El primer set de Hyperion', cover:'imagenes/cartas/set dorado/Portada-set-dorado.jpg' }
];

/* IMÁGENES: guarda tus archivos en la carpeta /imagenes.
   · Ligas   →  imagenes/ligas/<id>.<ext>        (ej. imagenes/ligas/laliga.png)
   · Equipos →  imagenes/escudos/<liga>/<nombre>.<ext>
                (ej. imagenes/escudos/laliga/real-madrid.png)
   Si tus archivos son .jpg, .webp, .svg… cambia IMG_EXT.
   También puedes forzar una ruta concreta con  logo:'...'  (liga)  o  img:'...'  (equipo). */
const IMG_EXT = 'png';

/* LIGAS: cada liga es un bloque del apartado "MI EQUIPO".
   Añade o quita ligas/equipos aquí. c1/c2 = colores de la insignia de respaldo. */
const LIGAS = [
  { id:'laliga', nombre:'LaLiga EA Sports', pais:'España', bandera:'🇪🇸', color:'#f6c445', equipos:[
    { nom:'Alavés',                abbr:'ALA', c1:'#0d4ea6', c2:'#1c6fd1' },
    { nom:'Athletic Club',         abbr:'ATH', c1:'#d0021b', c2:'#8c0113' },
    { nom:'Atlético de Madrid',    abbr:'ATM', c1:'#cb3524', c2:'#1b2c5e' },
    { nom:'FC Barcelona',          abbr:'BAR', c1:'#a50044', c2:'#004d98' },
    { nom:'Celta de Vigo',         abbr:'CEL', c1:'#1892d6', c2:'#0b5ca8' },
    { nom:'Elche',                 abbr:'ELC', c1:'#0b8a3e', c2:'#066128' },
    { nom:'Espanyol',              abbr:'ESP', c1:'#007fc8', c2:'#005a8f' },
    { nom:'Getafe',                abbr:'GET', c1:'#005999', c2:'#003a63' },
    { nom:'Girona',                abbr:'GIR', c1:'#d61f26', c2:'#8f1116' },
    { nom:'Levante',               abbr:'LEV', c1:'#b4053e', c2:'#7a0229' },
    { nom:'Mallorca',              abbr:'MLL', c1:'#e20613', c2:'#a1040d' },
    { nom:'Osasuna',               abbr:'OSA', c1:'#d81e05', c2:'#8f1203' },
    { nom:'Rayo Vallecano',        abbr:'RAY', c1:'#e53027', c2:'#a11d18' },
    { nom:'Real Betis',            abbr:'BET', c1:'#00954c', c2:'#006633' },
    { nom:'Real Madrid',           abbr:'RMA', c1:'#f7f7f7', c2:'#b9c0c9' },
    { nom:'Real Oviedo',           abbr:'OVI', c1:'#0a4b9d', c2:'#06326a' },
    { nom:'Real Sociedad',         abbr:'RSO', c1:'#0067b1', c2:'#f0f4f8' },
    { nom:'Sevilla',               abbr:'SEV', c1:'#d6102f', c2:'#8f0a1f' },
    { nom:'Valencia',              abbr:'VAL', c1:'#e69500', c2:'#b06f00' },
    { nom:'Villarreal',            abbr:'VIL', c1:'#ffe500', c2:'#c9b400' }
  ]},
  { id:'premier', nombre:'Premier League', pais:'Inglaterra', bandera:'🇬🇧', color:'#a855f7', equipos:[
    { nom:'Arsenal',               abbr:'ARS', c1:'#ef0107', c2:'#9c0006' },
    { nom:'Aston Villa',           abbr:'AVL', c1:'#95bfe5', c2:'#670e36' },
    { nom:'Bournemouth',           abbr:'BOU', c1:'#da291c', c2:'#111111' },
    { nom:'Brentford',             abbr:'BRE', c1:'#e30613', c2:'#a8040e' },
    { nom:'Brighton',              abbr:'BHA', c1:'#0057b8', c2:'#003a80' },
    { nom:'Burnley',               abbr:'BUR', c1:'#6c1d45', c2:'#99d6ea' },
    { nom:'Chelsea',               abbr:'CHE', c1:'#034694', c2:'#0b2d5e' },
    { nom:'Crystal Palace',        abbr:'CRY', c1:'#1b458f', c2:'#c4122e' },
    { nom:'Everton',               abbr:'EVE', c1:'#003399', c2:'#001a4d' },
    { nom:'Fulham',                abbr:'FUL', c1:'#ffffff', c2:'#151515' },
    { nom:'Leeds United',          abbr:'LEE', c1:'#ffffff', c2:'#1d428a' },
    { nom:'Liverpool',             abbr:'LIV', c1:'#c8102e', c2:'#7a0a1c' },
    { nom:'Manchester City',       abbr:'MCI', c1:'#6cabdd', c2:'#1c2c5b' },
    { nom:'Manchester United',     abbr:'MUN', c1:'#da291c', c2:'#ffe500' },
    { nom:'Newcastle United',      abbr:'NEW', c1:'#241f20', c2:'#ffffff' },
    { nom:'Nottingham Forest',     abbr:'NFO', c1:'#dd0000', c2:'#7d0000' },
    { nom:'Sunderland',            abbr:'SUN', c1:'#eb172b', c2:'#ffffff' },
    { nom:'Tottenham',             abbr:'TOT', c1:'#ffffff', c2:'#132257' },
    { nom:'West Ham',              abbr:'WHU', c1:'#7a263a', c2:'#1bb1e7' },
    { nom:'Wolverhampton',         abbr:'WOL', c1:'#fdb913', c2:'#231f20' }
  ]},
  { id:'seriea', nombre:'Serie A', pais:'Italia', bandera:'🇮🇹', color:'#22d3ee', equipos:[
    { nom:'Atalanta',              abbr:'ATA', c1:'#1e71b8', c2:'#0d3f6b' },
    { nom:'Bologna',               abbr:'BOL', c1:'#a21c26', c2:'#6b1017' },
    { nom:'Cagliari',              abbr:'CAG', c1:'#b31b34', c2:'#1b2f5e' },
    { nom:'Como',                  abbr:'COM', c1:'#0b4da2', c2:'#f0f4f8' },
    { nom:'Cremonese',             abbr:'CRE', c1:'#c8102e', c2:'#8a0a1f' },
    { nom:'Fiorentina',            abbr:'FIO', c1:'#582c83', c2:'#3a1d58' },
    { nom:'Genoa',                 abbr:'GEN', c1:'#b3202a', c2:'#1c2f6b' },
    { nom:'Hellas Verona',         abbr:'VER', c1:'#facc15', c2:'#1c2f6b' },
    { nom:'Inter',                 abbr:'INT', c1:'#0068a8', c2:'#0b2b4a' },
    { nom:'Juventus',              abbr:'JUV', c1:'#111111', c2:'#f0f0f0' },
    { nom:'Lazio',                 abbr:'LAZ', c1:'#87d8f7', c2:'#0b6fa4' },
    { nom:'Lecce',                 abbr:'LEC', c1:'#f2c200', c2:'#b28f00' },
    { nom:'Milan',                 abbr:'MIL', c1:'#fb090b', c2:'#8a0406' },
    { nom:'Napoli',                abbr:'NAP', c1:'#12a0d7', c2:'#0b6b93' },
    { nom:'Parma',                 abbr:'PAR', c1:'#ffe600', c2:'#c9b400' },
    { nom:'Pisa',                  abbr:'PIS', c1:'#0b2b4a', c2:'#1c4a7a' },
    { nom:'Roma',                  abbr:'ROM', c1:'#8e1f2f', c2:'#5c1220' },
    { nom:'Sassuolo',              abbr:'SAS', c1:'#00a752', c2:'#00713a' },
    { nom:'Torino',                abbr:'TOR', c1:'#8a1e2d', c2:'#5c1220' },
    { nom:'Udinese',               abbr:'UDI', c1:'#111111', c2:'#7a7a7a' }
  ]},
  { id:'bundesliga', nombre:'Bundesliga', pais:'Alemania', bandera:'🇩🇪', color:'#ef4444', equipos:[
    { nom:'Augsburgo',             abbr:'FCA', c1:'#ba3733', c2:'#7d1f1c' },
    { nom:'Bayer Leverkusen',      abbr:'B04', c1:'#e32221', c2:'#1c2c5e' },
    { nom:'Bayern Múnich',         abbr:'FCB', c1:'#dc052d', c2:'#1c2c5e' },
    { nom:'Borussia Dortmund',     abbr:'BVB', c1:'#fde100', c2:'#111111' },
    { nom:'Borussia Mönchengladbach', abbr:'BMG', c1:'#111111', c2:'#00a651' },
    { nom:'Eintracht Fráncfort',   abbr:'SGE', c1:'#e1000f', c2:'#111111' },
    { nom:'Friburgo',              abbr:'SCF', c1:'#e2001a', c2:'#111111' },
    { nom:'Hamburgo',              abbr:'HSV', c1:'#0b4ea2', c2:'#061f4a' },
    { nom:'Heidenheim',            abbr:'FCH', c1:'#e30613', c2:'#1c2c5e' },
    { nom:'Hoffenheim',            abbr:'TSG', c1:'#1961b5', c2:'#0b3a73' },
    { nom:'Colonia',               abbr:'KOE', c1:'#ed1c24', c2:'#f0f4f8' },
    { nom:'Maguncia 05',           abbr:'M05', c1:'#c3141e', c2:'#6e0a10' },
    { nom:'RB Leipzig',            abbr:'RBL', c1:'#dd0741', c2:'#1c2c5e' },
    { nom:'St. Pauli',             abbr:'STP', c1:'#5a3a26', c2:'#2b1a10' },
    { nom:'Stuttgart',             abbr:'VFB', c1:'#e32219', c2:'#f0f4f8' },
    { nom:'Unión Berlín',          abbr:'FCU', c1:'#eb1923', c2:'#8a0d14' },
    { nom:'Werder Bremen',         abbr:'SVW', c1:'#1d9053', c2:'#0d5c33' },
    { nom:'Wolfsburgo',            abbr:'WOB', c1:'#65b32e', c2:'#3f7a1c' }
  ]},
  { id:'ligue1', nombre:'Ligue 1', pais:'Francia', bandera:'🇫🇷', color:'#10b981', equipos:[
    { nom:'Angers',                abbr:'SCO', c1:'#111111', c2:'#f0f0f0' },
    { nom:'Auxerre',               abbr:'AJA', c1:'#0b4ea2', c2:'#f0f4f8' },
    { nom:'Brest',                 abbr:'SB29', c1:'#e30613', c2:'#f0f4f8' },
    { nom:'Le Havre',              abbr:'HAC', c1:'#0b6ba8', c2:'#87ceeb' },
    { nom:'Lens',                  abbr:'RCL', c1:'#ffe500', c2:'#e30613' },
    { nom:'Lille',                 abbr:'LOSC', c1:'#e01e13', c2:'#8f120b' },
    { nom:'Lorient',               abbr:'FCL', c1:'#f58220', c2:'#b85c10' },
    { nom:'Lyon',                  abbr:'OL', c1:'#0b4ea2', c2:'#f0f4f8' },
    { nom:'Marsella',              abbr:'OM', c1:'#2faee0', c2:'#0b6fa4' },
    { nom:'Metz',                  abbr:'FCM', c1:'#7a1f2b', c2:'#4d121a' },
    { nom:'Mónaco',                abbr:'ASM', c1:'#e63329', c2:'#f0f4f8' },
    { nom:'Nantes',                abbr:'FCN', c1:'#fcd405', c2:'#0b8a3e' },
    { nom:'Niza',                  abbr:'OGCN', c1:'#c8102e', c2:'#111111' },
    { nom:'Paris FC',              abbr:'PFC', c1:'#0b3a8c', c2:'#061f4a' },
    { nom:'Paris Saint-Germain',   abbr:'PSG', c1:'#004170', c2:'#da291c' },
    { nom:'Rennes',                abbr:'SRFC', c1:'#e13327', c2:'#8f1a12' },
    { nom:'Estrasburgo',           abbr:'RCSA', c1:'#0b6bb5', c2:'#f0f4f8' },
    { nom:'Toulouse',              abbr:'TFC', c1:'#5f259f', c2:'#3a1762' }
  ]},
  { id:'ligamx', nombre:'Liga MX', pais:'México', bandera:'🇲🇽', color:'#f97316', equipos:[
    { nom:'América',               abbr:'AME', c1:'#ffe000', c2:'#0b2a5b' },
    { nom:'Atlas',                 abbr:'ATS', c1:'#e30613', c2:'#111111' },
    { nom:'Atlético San Luis',     abbr:'ASL', c1:'#d81e05', c2:'#8f1203' },
    { nom:'Cruz Azul',             abbr:'CAZ', c1:'#0033a0', c2:'#001f5c' },
    { nom:'Guadalajara',           abbr:'CHI', c1:'#e30613', c2:'#f0f4f8' },
    { nom:'Juárez',                abbr:'JUA', c1:'#0b8a3e', c2:'#066128' },
    { nom:'León',                  abbr:'LEO', c1:'#00a651', c2:'#00713a' },
    { nom:'Mazatlán',              abbr:'MAZ', c1:'#5f259f', c2:'#3a1762' },
    { nom:'Monterrey',             abbr:'MTY', c1:'#0033a0', c2:'#f0f4f8' },
    { nom:'Necaxa',                abbr:'NEC', c1:'#e30613', c2:'#f0f4f8' },
    { nom:'Pachuca',               abbr:'PAC', c1:'#0b4ea2', c2:'#f0f4f8' },
    { nom:'Puebla',                abbr:'PUE', c1:'#0b4ea2', c2:'#f0f4f8' },
    { nom:'Querétaro',             abbr:'QRO', c1:'#111111', c2:'#1c1c1c' },
    { nom:'Santos Laguna',         abbr:'SAN', c1:'#0b8a3e', c2:'#f0f4f8' },
    { nom:'Tigres',                abbr:'TIG', c1:'#f2c200', c2:'#0b2a5b' },
    { nom:'Tijuana',               abbr:'XOL', c1:'#e30613', c2:'#111111' },
    { nom:'Toluca',                abbr:'TOL', c1:'#e30613', c2:'#f0f4f8' },
    { nom:'Pumas',                 abbr:'PUM', c1:'#0b2a5b', c2:'#ffd700' }
  ]},
  { id:'jleague', nombre:'J1 League', pais:'Japón', bandera:'🇯🇵', color:'#e11d48', equipos:[
    { nom:'Avispa Fukuoka',        abbr:'AVI', c1:'#003399', c2:'#e6007e' },
    { nom:'Cerezo Osaka',          abbr:'CRZ', c1:'#e6007e', c2:'#1d2088' },
    { nom:'FC Machida Zelvia',     abbr:'ZEL', c1:'#0b4ea2', c2:'#d81e05' },
    { nom:'FC Tokyo',              abbr:'FCT', c1:'#0b4ea2', c2:'#e60012' },
    { nom:'Fagiano Okayama',       abbr:'FAG', c1:'#0b3a8c', c2:'#e60012' },
    { nom:'Gamba Osaka',           abbr:'GAM', c1:'#003399', c2:'#111111' },
    { nom:'JEF United Chiba',      abbr:'JEF', c1:'#f6c445', c2:'#e60012' },
    { nom:'Kashima Antlers',       abbr:'KAS', c1:'#e60012', c2:'#111111' },
    { nom:'Kashiwa Reysol',        abbr:'REY', c1:'#ffd900', c2:'#111111' },
    { nom:'Kawasaki Frontale',     abbr:'KAW', c1:'#00a0e9', c2:'#111111' },
    { nom:'Kyoto Sanga',           abbr:'KYO', c1:'#5f259f', c2:'#f6c445' },
    { nom:'Mito HollyHock',        abbr:'MIT', c1:'#0b4ea2', c2:'#f6c445' },
    { nom:'Nagoya Grampus',        abbr:'NGY', c1:'#e60012', c2:'#f6c445' },
    { nom:'Sanfrecce Hiroshima',   abbr:'SFR', c1:'#5f259f', c2:'#e60012' },
    { nom:'Shimizu S-Pulse',       abbr:'SPU', c1:'#f58220', c2:'#0b4ea2' },
    { nom:'Tokyo Verdy',           abbr:'TVD', c1:'#00a040', c2:'#f6c445' },
    { nom:'Urawa Red Diamonds',    abbr:'URA', c1:'#e60012', c2:'#111111' },
    { nom:'V-Varen Nagasaki',      abbr:'VVN', c1:'#0b4ea2', c2:'#f58220' },
    { nom:'Vissel Kobe',           abbr:'KOB', c1:'#8e1f2f', c2:'#111111' },
    { nom:'Yokohama F. Marinos',   abbr:'YFM', c1:'#003399', c2:'#e60012' }
  ]},
  { id:'bluelock', nombre:'Blue Lock', pais:'Anime', bandera:'⚽', color:'#3b82f6', equipos:[
    { nom:'Bastard München',       abbr:'BMU', c1:'#111111', c2:'#c8102e' },
    { nom:'Manshine City',         abbr:'MSC', c1:'#e8eef5', c2:'#1e3a8a' },
    { nom:'FC Barcha',             abbr:'BCH', c1:'#004d98', c2:'#a50044' },
    { nom:'PXG',                   abbr:'PXG', c1:'#0b1f4b', c2:'#e60012' },
    { nom:'Ubers',                 abbr:'UBR', c1:'#111111', c2:'#d4af37' },
    { nom:'Blue Lock Eleven',      abbr:'B11', c1:'#1d4ed8', c2:'#0b1220' }
  ]},
  { id:'argentina', nombre:'Liga Profesional', pais:'Argentina', bandera:'🇦🇷', color:'#38bdf8', equipos:[
    { nom:'Aldosivi',              abbr:'ALD', c1:'#f6c445', c2:'#0b8a3e' },
    { nom:'Argentinos Juniors',    abbr:'AJR', c1:'#d81e05', c2:'#f0f4f8' },
    { nom:'Atlético Tucumán',      abbr:'ATU', c1:'#75aadb', c2:'#f0f4f8' },
    { nom:'Banfield',              abbr:'BAN', c1:'#0b8a3e', c2:'#f0f4f8' },
    { nom:'Barracas Central',      abbr:'BCA', c1:'#d81e05', c2:'#f0f4f8' },
    { nom:'Belgrano',              abbr:'BLG', c1:'#75aadb', c2:'#f0f4f8' },
    { nom:'Boca Juniors',          abbr:'BOC', c1:'#0b2a5b', c2:'#f6c445' },
    { nom:'Central Córdoba',       abbr:'CCO', c1:'#111111', c2:'#f0f4f8' },
    { nom:'Defensa y Justicia',    abbr:'DYJ', c1:'#0b8a3e', c2:'#f6c445' },
    { nom:'Deportivo Riestra',     abbr:'RIE', c1:'#111111', c2:'#f0f4f8' },
    { nom:'Estudiantes de La Plata', abbr:'ELP', c1:'#d81e05', c2:'#f0f4f8' },
    { nom:'Estudiantes de Río Cuarto', abbr:'ERC', c1:'#0b8a3e', c2:'#f0f4f8' },
    { nom:'Gimnasia La Plata',     abbr:'GLP', c1:'#f0f4f8', c2:'#0b2a5b' },
    { nom:'Gimnasia de Mendoza',   abbr:'GDM', c1:'#f0f4f8', c2:'#0b8a3e' },
    { nom:'Huracán',               abbr:'HUR', c1:'#f0f4f8', c2:'#d81e05' },
    { nom:'Independiente',         abbr:'IND', c1:'#d81e05', c2:'#f0f4f8' },
    { nom:'Independiente Rivadavia', abbr:'IRV', c1:'#0b4ea2', c2:'#f0f4f8' },
    { nom:'Instituto',             abbr:'INS', c1:'#d81e05', c2:'#f0f4f8' },
    { nom:'Lanús',                 abbr:'LAN', c1:'#8e1f2f', c2:'#f0f4f8' },
    { nom:'Newell\'s Old Boys',    abbr:'NOB', c1:'#d81e05', c2:'#111111' },
    { nom:'Platense',              abbr:'PLA', c1:'#f0f4f8', c2:'#6b4a2b' },
    { nom:'Racing Club',           abbr:'RAC', c1:'#75aadb', c2:'#f0f4f8' },
    { nom:'River Plate',           abbr:'RIV', c1:'#f0f4f8', c2:'#d81e05' },
    { nom:'Rosario Central',       abbr:'ROS', c1:'#0b3a8c', c2:'#f6c445' },
    { nom:'San Lorenzo',           abbr:'SLO', c1:'#0b2a5b', c2:'#d81e05' },
    { nom:'Sarmiento',             abbr:'SAR', c1:'#0b8a3e', c2:'#f0f4f8' },
    { nom:'Talleres',              abbr:'TAL', c1:'#0b2a5b', c2:'#f0f4f8' },
    { nom:'Tigre',                 abbr:'TGR', c1:'#d81e05', c2:'#0b2a5b' },
    { nom:'Unión',                 abbr:'UNI', c1:'#d81e05', c2:'#f0f4f8' },
    { nom:'Vélez Sarsfield',       abbr:'VEL', c1:'#f0f4f8', c2:'#0b2a5b' }
  ]},
  { id:'colombia', nombre:'Liga BetPlay', pais:'Colombia', bandera:'🇨🇴', color:'#facc15', equipos:[
    { nom:'Águilas Doradas',       abbr:'AGU', c1:'#f6c445', c2:'#111111' },
    { nom:'Alianza FC',            abbr:'ALI', c1:'#0b8a3e', c2:'#f6c445' },
    { nom:'América de Cali',       abbr:'AMC', c1:'#d81e05', c2:'#f0f4f8' },
    { nom:'Atlético Bucaramanga',  abbr:'BUC', c1:'#f6c445', c2:'#0b8a3e' },
    { nom:'Atlético Nacional',     abbr:'NAC', c1:'#0b8a3e', c2:'#f0f4f8' },
    { nom:'Boyacá Chicó',          abbr:'BYC', c1:'#d81e05', c2:'#f0f4f8' },
    { nom:'Cúcuta Deportivo',      abbr:'CUC', c1:'#d81e05', c2:'#111111' },
    { nom:'Deportes Tolima',       abbr:'TOLI', c1:'#f6c445', c2:'#d81e05' },
    { nom:'Deportivo Cali',        abbr:'CAL', c1:'#0b8a3e', c2:'#f0f4f8' },
    { nom:'Deportivo Pasto',       abbr:'PAS', c1:'#d81e05', c2:'#0b2a5b' },
    { nom:'Deportivo Pereira',     abbr:'DPE', c1:'#f6c445', c2:'#d81e05' },
    { nom:'Fortaleza CEIF',        abbr:'FOR', c1:'#111111', c2:'#f6c445' },
    { nom:'Independiente Medellín',abbr:'DIM', c1:'#d81e05', c2:'#0b2a5b' },
    { nom:'Internacional de Bogotá',abbr:'IBG', c1:'#5f259f', c2:'#f0f4f8' },
    { nom:'Jaguares de Córdoba',   abbr:'JAG', c1:'#d81e05', c2:'#111111' },
    { nom:'Junior de Barranquilla',abbr:'JUN', c1:'#d81e05', c2:'#0b2a5b' },
    { nom:'Llaneros',              abbr:'LLA', c1:'#f6c445', c2:'#0b8a3e' },
    { nom:'Millonarios',           abbr:'MILL', c1:'#0b2a5b', c2:'#f0f4f8' },
    { nom:'Once Caldas',           abbr:'ONC', c1:'#f0f4f8', c2:'#111111' },
    { nom:'Santa Fe',              abbr:'SFE', c1:'#d81e05', c2:'#f0f4f8' }
  ]},
  { id:'salvador', nombre:'Primera División', pais:'El Salvador', bandera:'🇸🇻', color:'#0f47af', equipos:[
    { nom:'Águila',                abbr:'AGL', c1:'#0b4ea2', c2:'#f0f4f8' },
    { nom:'Alianza',               abbr:'ALZ', c1:'#f0f4f8', c2:'#0b4ea2' },
    { nom:'Atlético Balboa',       abbr:'BAL', c1:'#0b4ea2', c2:'#f0f4f8' },
    { nom:'Cacahuatique',          abbr:'CAC', c1:'#0b8a3e', c2:'#f6c445' },
    { nom:'FAS',                   abbr:'FAS', c1:'#0b4ea2', c2:'#f0f4f8' },
    { nom:'Fuerte San Francisco',  abbr:'FSF', c1:'#d81e05', c2:'#f0f4f8' },
    { nom:'INCA-Aruba',            abbr:'INC', c1:'#d81e05', c2:'#0b4ea2' },
    { nom:'Inter Santa Tecla',     abbr:'IST', c1:'#0b8a3e', c2:'#111111' },
    { nom:'Isidro Metapán',        abbr:'MET', c1:'#d81e05', c2:'#f0f4f8' },
    { nom:'Luis Ángel Firpo',      abbr:'FIR', c1:'#0b4ea2', c2:'#f0f4f8' },
    { nom:'Municipal Limeño',      abbr:'MLI', c1:'#0b8a3e', c2:'#f0f4f8' },
    { nom:'Platense',              abbr:'PLT', c1:'#f0f4f8', c2:'#111111' }
  ]},
  { id:'brasil', nombre:'Brasileirão Série A', pais:'Brasil', bandera:'🇧🇷', color:'#009c3b', equipos:[
    { nom:'Athletico Paranaense',  abbr:'CAP', c1:'#d81e05', c2:'#111111' },
    { nom:'Atlético Mineiro',      abbr:'CAM', c1:'#111111', c2:'#f0f4f8' },
    { nom:'Bahia',                 abbr:'BAH', c1:'#0b4ea2', c2:'#d81e05' },
    { nom:'Botafogo',              abbr:'BOT', c1:'#111111', c2:'#f0f4f8' },
    { nom:'Chapecoense',           abbr:'CHA', c1:'#0b8a3e', c2:'#f0f4f8' },
    { nom:'Corinthians',           abbr:'COR', c1:'#111111', c2:'#f0f4f8' },
    { nom:'Coritiba',              abbr:'CTB', c1:'#0b8a3e', c2:'#f0f4f8' },
    { nom:'Cruzeiro',              abbr:'CRU', c1:'#0b3a8c', c2:'#f0f4f8' },
    { nom:'Flamengo',              abbr:'FLA', c1:'#d81e05', c2:'#111111' },
    { nom:'Fluminense',            abbr:'FLU', c1:'#8e1f2f', c2:'#0b8a3e' },
    { nom:'Grêmio',                abbr:'GRE', c1:'#0b4ea2', c2:'#111111' },
    { nom:'Internacional',         abbr:'SCI', c1:'#d81e05', c2:'#f0f4f8' },
    { nom:'Mirassol',              abbr:'MIR', c1:'#f6c445', c2:'#0b8a3e' },
    { nom:'Palmeiras',             abbr:'PAL', c1:'#0b8a3e', c2:'#f0f4f8' },
    { nom:'Red Bull Bragantino',   abbr:'RBB', c1:'#f0f4f8', c2:'#d81e05' },
    { nom:'Remo',                  abbr:'REM', c1:'#0b3a8c', c2:'#f0f4f8' },
    { nom:'Santos',                abbr:'STS', c1:'#f0f4f8', c2:'#111111' },
    { nom:'São Paulo',             abbr:'SAO', c1:'#f0f4f8', c2:'#d81e05' },
    { nom:'Vasco da Gama',         abbr:'VAS', c1:'#111111', c2:'#f0f4f8' },
    { nom:'Vitória',               abbr:'VIT', c1:'#d81e05', c2:'#111111' }
  ]},
  { id:'selecciones', nombre:'Selecciones', pais:'Internacional', bandera:'🌍', color:'#14b8a6', equipos:[
    /* ——— Sudamérica ——— */
    { nom:'Argentina',             abbr:'ARG', c1:'#75aadb', c2:'#f0f4f8' },
    { nom:'Brasil',                abbr:'BRA', c1:'#ffdf00', c2:'#009c3b' },
    { nom:'Uruguay',               abbr:'URU', c1:'#4aa3df', c2:'#f0f4f8' },
    { nom:'Colombia',              abbr:'COL', c1:'#fcd116', c2:'#003893' },
    { nom:'Chile',                 abbr:'CHL', c1:'#d52b1e', c2:'#0039a6' },
    { nom:'Ecuador',               abbr:'ECU', c1:'#ffdd00', c2:'#034ea2' },
    { nom:'Perú',                  abbr:'PER', c1:'#d91023', c2:'#f0f4f8' },
    /* ——— Concacaf ——— */
    { nom:'México',                abbr:'MEX', c1:'#006847', c2:'#ce1126' },
    { nom:'Estados Unidos',        abbr:'USA', c1:'#3c3b6e', c2:'#b22234' },
    { nom:'Canadá',                abbr:'CAN', c1:'#d80621', c2:'#f0f4f8' },
    { nom:'Costa Rica',            abbr:'CRC', c1:'#002b7f', c2:'#ce1126' },
    { nom:'El Salvador',           abbr:'SLV', c1:'#0f47af', c2:'#f0f4f8' },
    { nom:'Honduras',              abbr:'HON', c1:'#0073cf', c2:'#f0f4f8' },
    /* ——— Europa ——— */
    { nom:'España',                abbr:'ESP', c1:'#c60b1e', c2:'#ffc400' },
    { nom:'Francia',               abbr:'FRA', c1:'#0055a4', c2:'#ef4135' },
    { nom:'Alemania',              abbr:'GER', c1:'#111111', c2:'#dd0000' },
    { nom:'Italia',                abbr:'ITA', c1:'#0066aa', c2:'#f0f4f8' },
    { nom:'Inglaterra',            abbr:'ENG', c1:'#f7f7f7', c2:'#cf142b' },
    { nom:'Portugal',              abbr:'POR', c1:'#006600', c2:'#ff0000' },
    { nom:'Países Bajos',          abbr:'NED', c1:'#f36c21', c2:'#f0f4f8' },
    { nom:'Bélgica',               abbr:'BEL', c1:'#111111', c2:'#fdda24' },
    { nom:'Croacia',               abbr:'CRO', c1:'#d81e05', c2:'#f0f4f8' },
    { nom:'Suiza',                 abbr:'SUI', c1:'#d52b1e', c2:'#f0f4f8' },
    { nom:'Dinamarca',             abbr:'DEN', c1:'#c60c30', c2:'#f0f4f8' },
    /* ——— Asia y Oceanía ——— */
    { nom:'Japón',                 abbr:'JPN', c1:'#bc002d', c2:'#f0f4f8' },
    { nom:'Corea del Sur',         abbr:'KOR', c1:'#cd2e3a', c2:'#0047a0' },
    { nom:'Australia',             abbr:'AUS', c1:'#ffcd00', c2:'#00843d' },
    /* ——— África ——— */
    { nom:'Marruecos',             abbr:'MAR', c1:'#c1272d', c2:'#006233' },
    { nom:'Senegal',               abbr:'SEN', c1:'#00853f', c2:'#fdef42' },
    { nom:'Nigeria',               abbr:'NGA', c1:'#008751', c2:'#f0f4f8' },
    { nom:'Egipto',                abbr:'EGY', c1:'#ce1126', c2:'#111111' },
    { nom:'Cabo Verde',            abbr:'CPV', c1:'#003893', c2:'#cf2027' }
  ]}
];

/* Iconos SVG de los sobres */
const ICONOS = {
  shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l8 3.2V11c0 5-3.4 8.6-8 11-4.6-2.4-8-6-8-11V5.2L12 2z"/><path d="M12 6.5l4.5 1.8v3.2c0 2.6-1.8 4.5-4.5 5.9-2.7-1.4-4.5-3.3-4.5-5.9V8.3L12 6.5z"/></svg>',
  star:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2.5l2.3 6.2 6.2 2.3-6.2 2.3L12 19.5l-2.3-6.2-6.2-2.3 6.2-2.3L12 2.5z"/><path d="M19 15.5l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4z"/></svg>',
  flame:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',
  zap:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  sun:'<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="4" fill="currentColor"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="12" y1="1.5" x2="12" y2="4.5"/><line x1="12" y1="19.5" x2="12" y2="22.5"/><line x1="1.5" y1="12" x2="4.5" y2="12"/><line x1="19.5" y1="12" x2="22.5" y2="12"/><line x1="4.6" y1="4.6" x2="6.7" y2="6.7"/><line x1="17.3" y1="17.3" x2="19.4" y2="19.4"/><line x1="19.4" y1="4.6" x2="17.3" y2="6.7"/><line x1="6.7" y1="17.3" x2="4.6" y2="19.4"/></g></svg>'
};
const SUN_SVG = '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="12" y1="1.5" x2="12" y2="4.5"/><line x1="12" y1="19.5" x2="12" y2="22.5"/><line x1="1.5" y1="12" x2="4.5" y2="12"/><line x1="19.5" y1="12" x2="22.5" y2="12"/><line x1="4.6" y1="4.6" x2="6.7" y2="6.7"/><line x1="17.3" y1="17.3" x2="19.4" y2="19.4"/><line x1="19.4" y1="4.6" x2="17.3" y2="6.7"/><line x1="6.7" y1="17.3" x2="4.6" y2="19.4"/></g></svg>';
const SOUND_ON  = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const SOUND_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>';

/* Búsqueda de ligas y equipos (datos puros) */
function ligaDe(id){
  return LIGAS.find(function(l){ return l.id === id; }) || null;
}
function equipoDe(ligaId, nom){
  const l = ligaDe(ligaId);
  return l ? (l.equipos.find(function(e){ return e.nom === nom; }) || null) : null;
}

