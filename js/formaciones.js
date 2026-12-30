'use strict';
/* ════════════════════════════════════════════════════════════════
   FORMACIONES · COORDENADAS COMPARTIDAS (PLANTILLA Y VISOR)
   x / y en porcentaje del campo. El POR va abajo (y 91).
   El rival se dibuja con el eje invertido (x = 100 - x, y = 100 - y).
   ════════════════════════════════════════════════════════════════ */
const FORMACIONES = {
  '4-3-3': [
    { z:'POR', x:50, y:91 },
    { z:'DEF', x:14, y:74 }, { z:'DEF', x:38, y:77 }, { z:'DEF', x:62, y:77 }, { z:'DEF', x:86, y:74 },
    { z:'MED', x:28, y:52 }, { z:'MED', x:50, y:56 }, { z:'MED', x:72, y:52 },
    { z:'DEL', x:22, y:25 }, { z:'DEL', x:50, y:19 }, { z:'DEL', x:78, y:25 }
  ],
  '4-4-2': [
    { z:'POR', x:50, y:91 },
    { z:'DEF', x:14, y:74 }, { z:'DEF', x:38, y:77 }, { z:'DEF', x:62, y:77 }, { z:'DEF', x:86, y:74 },
    { z:'MED', x:14, y:52 }, { z:'MED', x:38, y:56 }, { z:'MED', x:62, y:56 }, { z:'MED', x:86, y:52 },
    { z:'DEL', x:38, y:25 }, { z:'DEL', x:62, y:25 }
  ],
  '3-5-2': [
    { z:'POR', x:50, y:91 },
    { z:'DEF', x:25, y:77 }, { z:'DEF', x:50, y:79 }, { z:'DEF', x:75, y:77 },
    { z:'MED', x:12, y:54 }, { z:'MED', x:31, y:57 }, { z:'MED', x:50, y:52 }, { z:'MED', x:69, y:57 }, { z:'MED', x:88, y:54 },
    { z:'DEL', x:38, y:25 }, { z:'DEL', x:62, y:25 }
  ]
};
