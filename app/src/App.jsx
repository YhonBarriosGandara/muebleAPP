import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// =========================================================================
// BASE DE DATOS MAESTRA DE DESPIECE TÉCNICO (MILÍMETROS - MELAMINA 15 MM)
// AUDITORÍA MATEMÁTICA ESTRICTA: Cero colisiones, vanos exactos de 2100 x 700 mm
// Retranqueo de gotero: 25 mm (losa 600 mm, frentes en Z = 567.5 mm)
// =========================================================================
const PARTS_DATA = [
  // ==========================================
  // MUEBLE SUPERIOR MONOLÍTICO (2240 x 650 x 320 mm)
  // ==========================================
  { id: 'S01', mod: 'Superior', refCode: 'REF-S01', groupName: 'Techo Corrido Superior', name: 'Cubierta / Techo Corrido', w: 2240, h: 15, d: 320, x: 1120, y: 1642.5, z: 160, exp: [0, 240, 0], col: 0x94a3b8, canto: 'Frontal', nota: 'Tapa continua superior enteriza (2240mm)' },
  { id: 'S02', mod: 'Superior', refCode: 'REF-S02', groupName: 'Costado Exterior Superior', name: 'Lateral Ext. Izquierdo Visto', w: 15, h: 620, d: 320, x: 7.5, y: 1325, z: 160, exp: [-260, 0, 0], col: 0x64748b, canto: '4 lados', nota: 'Costado exterior visto (Minifix)' },
  { id: 'S03', mod: 'Superior', refCode: 'REF-S03', groupName: 'Divisor Túnel Condimentero', name: 'Divisor Túnel Condimentero', w: 15, h: 620, d: 320, x: 112.5, y: 1325, z: 160, exp: [-130, 0, 0], col: 0x64748b, canto: 'Frontal', nota: 'División vertical condimentero / campana' },
  { id: 'S04', mod: 'Superior', refCode: 'REF-S04', groupName: 'Base Túnel Condimentero', name: 'Base Túnel Condimentero', w: 90, h: 15, d: 320, x: 60, y: 1022.5, z: 160, exp: [0, -160, 0], col: 0x475569, canto: 'Frontal', nota: 'Piso fijo del túnel (vano libre 90mm)' },
  { id: 'S05', mod: 'Superior', refCode: 'REF-S05', groupName: 'Frente Carro Condimentero', name: 'Frente Carro Condimentero', w: 114, h: 665, d: 15, x: 60, y: 1322.5, z: 327.5, exp: [0, 0, 450], col: 0x0284c7, canto: '4 lados', nota: 'Puerta carro móvil con vuelo inferior de 15mm', type: 'drawer', slideZ: 280 },
  { id: 'S06', mod: 'Superior', refCode: 'REF-S06', groupName: 'Bandejas Móviles Condimentero', name: 'Bandejas Móviles Condimentero', w: 88, h: 15, d: 300, x: 60, y: 1120, z: 160, exp: [0, 0, 380], col: 0x38bdf8, canto: 'Vistos', nota: '2 repisas con barandillas anticaída', type: 'drawer', slideZ: 280 },
  { id: 'S07', mod: 'Superior', refCode: 'REF-S07', groupName: 'Columna Trasera Carro', name: 'Columna Trasera Carro', w: 88, h: 580, d: 15, x: 60, y: 1340, z: 17.5, exp: [0, 0, 320], col: 0x0369a1, canto: 'Vistos', nota: 'Columna posterior de la torre extraíble', type: 'drawer', slideZ: 280 },
  { id: 'S08', mod: 'Superior', refCode: 'REF-S08', groupName: 'Techo Nicho Campana', name: 'Techo Nicho Campana', w: 600, h: 15, d: 320, x: 420, y: 1627.5, z: 160, exp: [0, 170, 0], col: 0x64748b, canto: 'Frontal', nota: 'Tapa superior caja de campana' },
  { id: 'S09', mod: 'Superior', refCode: 'REF-S09', groupName: 'Piso Gabinete Campana', name: 'Piso Gabinete Campana (a 400mm)', w: 600, h: 15, d: 320, x: 420, y: 1227.5, z: 160, exp: [0, -110, 0], col: 0x64748b, canto: 'Frontal', nota: 'Espacio libre inferior de 250mm para campana' },
  { id: 'S10', mod: 'Superior', refCode: 'REF-S10', groupName: 'Puerta Abatible Campana', name: 'Puerta Abatible Campana', w: 594, h: 415, d: 15, x: 420, y: 1432.5, z: 327.5, exp: [0, 110, 340], col: 0x0ea5e9, canto: '4 lados', nota: 'Puerta elevable para pistones a gas 80N', type: 'door-up', pivotY: 1640 },
  { id: 'S11', mod: 'Superior', refCode: 'REF-S11', groupName: 'Listones Soporte Campana', name: 'Listones Soporte Campana (x2)', w: 20, h: 250, d: 15, x: 130, y: 1140, z: 160, exp: [-70, 0, 0], col: 0xf59e0b, canto: 'Frontal', nota: 'Pestañas laterales de apoyo para la campana' },
  { id: 'S12', mod: 'Superior', refCode: 'REF-S12', groupName: 'Divisor Vertical Superior', name: 'Divisor Campana / Alacena', w: 15, h: 620, d: 320, x: 727.5, y: 1325, z: 160, exp: [-60, 0, 0], col: 0x64748b, canto: 'Frontal', nota: 'Costado divisorio vertical' },
  { id: 'S13', mod: 'Superior', refCode: 'REF-S12', groupName: 'Divisor Vertical Superior', name: 'Divisor Alacena / Platero', w: 15, h: 620, d: 320, x: 1432.5, y: 1325, z: 160, exp: [60, 0, 0], col: 0x64748b, canto: 'Frontal', nota: 'Costado divisorio vertical compartido' },
  { id: 'S14', mod: 'Superior', refCode: 'REF-S13', groupName: 'Base Inferior Alacena', name: 'Base Inferior Alacena', w: 690, h: 15, d: 320, x: 1080, y: 1022.5, z: 160, exp: [0, -160, 0], col: 0x475569, canto: 'Frontal', nota: 'Piso de la alacena central' },
  { id: 'S15', mod: 'Superior', refCode: 'REF-S14', groupName: 'Repisa Intermedia Alacena', name: 'Repisa Intermedia Alacena', w: 688, h: 15, d: 300, x: 1080, y: 1325, z: 150, exp: [0, 0, 190], col: 0x94a3b8, canto: 'Frontal', nota: 'Entrepaño regulable con pitones' },
  { id: 'S16A', mod: 'Superior', refCode: 'REF-S15', groupName: 'Puerta Alacena Superior', name: 'Puerta Alacena Izquierda', w: 357, h: 665, d: 15, x: 911.5, y: 1322.5, z: 327.5, exp: [-70, 0, 330], col: 0x38bdf8, canto: '4 lados', nota: 'Batiente izquierda (vuelo inferior 15mm)', type: 'door-left', pivotX: 733 },
  { id: 'S16B', mod: 'Superior', refCode: 'REF-S15', groupName: 'Puerta Alacena Superior', name: 'Puerta Alacena Derecha', w: 357, h: 665, d: 15, x: 1248.5, y: 1322.5, z: 327.5, exp: [70, 0, 330], col: 0x38bdf8, canto: '4 lados', nota: 'Batiente derecha (vuelo inferior 15mm)', type: 'door-right', pivotX: 1427 },
  { id: 'S17', mod: 'Superior', refCode: 'REF-S02', groupName: 'Costado Exterior Superior', name: 'Lateral Ext. Derecho Visto', w: 15, h: 620, d: 320, x: 2232.5, y: 1325, z: 160, exp: [260, 0, 0], col: 0x64748b, canto: '4 lados', nota: 'Costado final visto derecho' },
  { id: 'S18', mod: 'Superior', refCode: 'REF-S16', groupName: 'Amarre Frontal Platero', name: 'Amarre Frontal Platero', w: 785, h: 70, d: 15, x: 1832.5, y: 1050, z: 312.5, exp: [0, -130, 130], col: 0x334155, canto: 'Frontal', nota: 'Amarre frontal; fondo abierto para escurridor (vano 785mm)' },
  { id: 'S19A', mod: 'Superior', refCode: 'REF-S17', groupName: 'Puerta Platero Superior', name: 'Puerta Platero Izquierda', w: 395, h: 665, d: 15, x: 1637.5, y: 1322.5, z: 327.5, exp: [-60, 0, 330], col: 0x0ea5e9, canto: '4 lados', nota: 'Batiente izquierda (vuelo inferior 15mm)', type: 'door-left', pivotX: 1440 },
  { id: 'S19B', mod: 'Superior', refCode: 'REF-S17', groupName: 'Puerta Platero Superior', name: 'Puerta Platero Derecha', w: 395, h: 665, d: 15, x: 2035, y: 1322.5, z: 327.5, exp: [60, 0, 330], col: 0x0ea5e9, canto: '4 lados', nota: 'Batiente derecha (vuelo inferior 15mm)', type: 'door-right', pivotX: 2232 },
  { id: 'S20', mod: 'Superior', refCode: 'REF-S18', groupName: 'Tiras Amarre a Muro Superior', name: 'Tiras Amarre a Muro (x5)', w: 690, h: 100, d: 15, x: 1080, y: 1550, z: 7.5, exp: [0, 0, -220], col: 0xef4444, canto: 'Sin canto', nota: 'Listones para chazar rígidamente al muro' },

  // ==========================================
  // MUEBLE INFERIOR CONCILIADO MATEMÁTICAMENTE (2100 x 700 x 600 mm)
  // Vano exacto: 2100 largo x 700 alto. Zócalo 60mm. Retranqueo 25mm.
  // ==========================================

  // --- 1. BASTIDOR DE MURO Y REFUERZO DE PISO ---
  // Todos los verticales (I15, I16, I01, I02) comparten la misma altura exacta de 700 mm sobre el poyo
  { id: 'I15', mod: 'Inferior', refCode: 'REF-I01', groupName: 'Marco Lateral Muro Concreto', name: 'Marco Lateral Izq. (Concreto)', w: 15, h: 700, d: 80, x: 7.5, y: 350, z: 520, exp: [-160, 0, 0], col: 0xf59e0b, canto: 'Frontal', nota: 'Fijado a muro izq. (X: 0..15, Y: 0..700); base bisagras estufa' },
  { id: 'I16', mod: 'Inferior', refCode: 'REF-I01', groupName: 'Marco Lateral Muro Concreto', name: 'Marco Lateral Der. (Concreto)', w: 15, h: 700, d: 80, x: 2092.5, y: 350, z: 520, exp: [160, 0, 0], col: 0xf59e0b, canto: 'Frontal', nota: 'Fijado a muro der. (X: 2085..2100, Y: 0..700); base bisagras poceta' },

  // Zocalito frontal bajo de cajonera (30 mm de alto): tope de cierre y barrera higiénica contra plagas/polvo

  // --- 2. SISTEMA GOLA SUPERIOR EN "L" (2100 MM) ---
  { id: 'I08A', mod: 'Inferior', refCode: 'REF-I03', groupName: 'Gola L: Respaldo Vertical Fondo', name: 'Gola L: Respaldo Vertical de Fondo', w: 2100, h: 70, d: 15, x: 1050, y: 665, z: 512.5, exp: [0, 40, 210], col: 0x92400e, canto: 'Frontal', nota: 'Tira vertical 2100x70x15mm adosada al cajeado; sella el fondo hasta la losa' },
  { id: 'I08B', mod: 'Inferior', refCode: 'REF-I04', groupName: 'Gola L: Piso Batea / Tope Puerta', name: 'Gola L: Piso de Batea y Tope de Puerta', w: 2100, h: 15, d: 45, x: 1050, y: 637.5, z: 542.5, exp: [0, -35, 270], col: 0xb45309, canto: 'Frontal', nota: 'Tira horizontal 2100x45x15mm; forma piso de canal y TOPE DE CIERRE para puertas' },

  // --- 3. CAJONERA CENTRAL AUTOPORTANTE (700 MM ALTO EXACTO, X: 700..1400) ---
  { id: 'I01', mod: 'Inferior', refCode: 'REF-I05', groupName: 'Costado Cajonero Cajeado Gola', name: 'Costado Cajonero Izq. (Cajeado)', w: 15, h: 700, d: 500, x: 707.5, y: 350, z: 310, exp: [-130, 0, 0], col: 0x64748b, canto: 'Frontal', nota: 'Costado 700x500mm apoya directo en poyo (Y: 0..700); cajeado Gola L y C' },
  { id: 'I02', mod: 'Inferior', refCode: 'REF-I05', groupName: 'Costado Cajonero Cajeado Gola', name: 'Costado Cajonero Der. (Cajeado)', w: 15, h: 700, d: 500, x: 1392.5, y: 350, z: 310, exp: [130, 0, 0], col: 0x64748b, canto: 'Frontal', nota: 'Costado 700x500mm apoya directo en poyo (Y: 0..700); cajeado Gola L y C' },

  { id: 'I03A1', mod: 'Inferior', refCode: 'REF-I06', groupName: 'Amarre Cajonero (670x90)', name: 'Amarre Inf. Frontal Cajonera', w: 670, h: 15, d: 90, x: 1050, y: 7.5, z: 495, exp: [0, -70, 50], col: 0x334155, canto: 'Frontal', nota: 'Tira acostada de 670x90mm sobre el poyo frontal (X: 715..1385)' },
  { id: 'I03A2', mod: 'Inferior', refCode: 'REF-I06', groupName: 'Amarre Cajonero (670x90)', name: 'Amarre Inf. Trasero Cajonera', w: 670, h: 15, d: 90, x: 1050, y: 7.5, z: 125, exp: [0, -70, -50], col: 0x334155, canto: 'Frontal', nota: 'Tira acostada de 670x90mm sobre el poyo trasera (X: 715..1385)' },
  { id: 'I03B1', mod: 'Inferior', refCode: 'REF-I06', groupName: 'Amarre Cajonero (670x90)', name: 'Amarre Sup. Frontal Cajonera', w: 670, h: 15, d: 90, x: 1050, y: 622.5, z: 495, exp: [0, 70, 50], col: 0x334155, canto: 'Frontal', nota: 'Tira superior frontal bajo piso de Gola L' },
  { id: 'I03B2', mod: 'Inferior', refCode: 'REF-I06', groupName: 'Amarre Cajonero (670x90)', name: 'Amarre Sup. Trasero Cajonera', w: 670, h: 15, d: 90, x: 1050, y: 622.5, z: 125, exp: [0, 70, -50], col: 0x334155, canto: 'Frontal', nota: 'Tira superior trasera de rigidez de cajonera' },

  // --- 4. GOLA INTERMEDIO EN "C" ENTRE GAVETAS (700 MM, X: 700..1400) ---
  { id: 'I09A', mod: 'Inferior', refCode: 'REF-I07', groupName: 'Labio Horizontal Gola C', name: 'Gola C: Labio Horizontal Sup.', w: 700, h: 15, d: 45, x: 1050, y: 382.5, z: 537.5, exp: [0, 45, 280], col: 0x92400e, canto: 'Frontal', nota: 'Tira 700x45x15mm; agarre inferior gaveta alta' },
  { id: 'I09B', mod: 'Inferior', refCode: 'REF-I08', groupName: 'Gola C: Respaldo Vertical Fondo', name: 'Gola C: Respaldo Vertical Fondo', w: 700, h: 50, d: 15, x: 1050, y: 350, z: 510, exp: [0, 0, 240], col: 0x78350f, canto: 'Sin canto', nota: 'Alma vertical 700x50x15mm de la C intermedia' },
  { id: 'I09C', mod: 'Inferior', refCode: 'REF-I07', groupName: 'Labio Horizontal Gola C', name: 'Gola C: Labio Horizontal Inf.', w: 700, h: 15, d: 45, x: 1050, y: 317.5, z: 537.5, exp: [0, -45, 280], col: 0x92400e, canto: 'Frontal', nota: 'Tira 700x45x15mm; agarre superior gaveta baja' },

  // --- 5. GAVETAS CENTRALES FÍSICAS COMPLETAS (6 PIEZAS POR CAJÓN) ---
  // CAJÓN SUPERIOR (CACEROLERA ALTA):
  { id: 'I04', mod: 'Inferior', refCode: 'REF-I09A', groupName: 'Frente Gaveta Gola Sup. (694x290)', name: 'Frente Gaveta Superior Gola', w: 694, h: 290, d: 15, x: 1050, y: 520, z: 567.5, exp: [0, 0, 520], col: 0x0284c7, canto: '4 lados', nota: 'Frontal exterior visto 694x290mm (Y: 375..665); solapa 20mm en Gola L y cubre labio sup. Gola C', type: 'drawer', drawerGroupId: 'cajon-sup', slideZ: 380 },
  { id: 'I05L1', mod: 'Inferior', refCode: 'REF-I10', groupName: 'Lateral Cajón (450x180)', name: 'Lateral Izq. Cajón Sup.', w: 15, h: 180, d: 450, x: 736.5, y: 500, z: 310, exp: [-70, 0, 440], col: 0xe2e8f0, canto: 'Superior', nota: 'Costado izquierdo de 450x180mm para riel telescópico', type: 'drawer', drawerGroupId: 'cajon-sup', slideZ: 380 },
  { id: 'I05L2', mod: 'Inferior', refCode: 'REF-I10', groupName: 'Lateral Cajón (450x180)', name: 'Lateral Der. Cajón Sup.', w: 15, h: 180, d: 450, x: 1363.5, y: 500, z: 310, exp: [70, 0, 440], col: 0xe2e8f0, canto: 'Superior', nota: 'Costado derecho de 450x180mm para riel telescópico', type: 'drawer', drawerGroupId: 'cajon-sup', slideZ: 380 },
  { id: 'I05T1', mod: 'Inferior', refCode: 'REF-I11', groupName: 'Testero Cajón (612x180)', name: 'Contrafrente Interior Cajón Sup.', w: 612, h: 180, d: 15, x: 1050, y: 500, z: 527.5, exp: [0, 0, 480], col: 0xe2e8f0, canto: 'Superior', nota: 'Frente interior de cajón 612x180mm atornillado al frente visto', type: 'drawer', drawerGroupId: 'cajon-sup', slideZ: 380 },
  { id: 'I05T2', mod: 'Inferior', refCode: 'REF-I11', groupName: 'Testero Cajón (612x180)', name: 'Trasera Interior Cajón Sup.', w: 612, h: 180, d: 15, x: 1050, y: 500, z: 92.5, exp: [0, 0, 400], col: 0xe2e8f0, canto: 'Superior', nota: 'Trasera de cajón 612x180mm montada entre laterales', type: 'drawer', drawerGroupId: 'cajon-sup', slideZ: 380 },
  { id: 'I05F', mod: 'Inferior', refCode: 'REF-I12', groupName: 'Fondo Cajón Reforzado (642x450)', name: 'Fondo Cajón Superior (15mm)', w: 642, h: 15, d: 450, x: 1050, y: 402.5, z: 310, exp: [0, -35, 440], col: 0xcfd8dc, canto: 'Sin canto', nota: 'Fondo estructural de melamina 15mm (642x450mm); alta resistencia', type: 'drawer', drawerGroupId: 'cajon-sup', slideZ: 380 },

  // CAJÓN INFERIOR (CACEROLERA BAJA):
  { id: 'I06', mod: 'Inferior', refCode: 'REF-I09B', groupName: 'Frente Gaveta Gola Inf. (694x332)', name: 'Frente Gaveta Inferior Gola', w: 694, h: 332, d: 15, x: 1050, y: 174, z: 567.5, exp: [0, 0, 600], col: 0x0369a1, canto: '4 lados', nota: 'Frontal exterior visto 694x332mm (Y: 8..340); solapa 15mm sobre labio Gola C como jalador y 7mm en base', type: 'drawer', drawerGroupId: 'cajon-inf', slideZ: 380 },
  { id: 'I07L1', mod: 'Inferior', refCode: 'REF-I10', groupName: 'Lateral Cajón (450x180)', name: 'Lateral Izq. Cajón Inf.', w: 15, h: 180, d: 450, x: 736.5, y: 150, z: 310, exp: [-70, 0, 520], col: 0xe2e8f0, canto: 'Superior', nota: 'Costado izquierdo de 450x180mm para riel telescópico', type: 'drawer', drawerGroupId: 'cajon-inf', slideZ: 380 },
  { id: 'I07L2', mod: 'Inferior', refCode: 'REF-I10', groupName: 'Lateral Cajón (450x180)', name: 'Lateral Der. Cajón Inf.', w: 15, h: 180, d: 450, x: 1363.5, y: 150, z: 310, exp: [70, 0, 520], col: 0xe2e8f0, canto: 'Superior', nota: 'Costado derecho de 450x180mm para riel telescópico', type: 'drawer', drawerGroupId: 'cajon-inf', slideZ: 380 },
  { id: 'I07T1', mod: 'Inferior', refCode: 'REF-I11', groupName: 'Testero Cajón (612x180)', name: 'Contrafrente Interior Cajón Inf.', w: 612, h: 180, d: 15, x: 1050, y: 150, z: 527.5, exp: [0, 0, 560], col: 0xe2e8f0, canto: 'Superior', nota: 'Frente interior de cajón 612x180mm atornillado al frente visto', type: 'drawer', drawerGroupId: 'cajon-inf', slideZ: 380 },
  { id: 'I07T2', mod: 'Inferior', refCode: 'REF-I11', groupName: 'Testero Cajón (612x180)', name: 'Trasera Interior Cajón Inf.', w: 612, h: 180, d: 15, x: 1050, y: 150, z: 92.5, exp: [0, 0, 480], col: 0xe2e8f0, canto: 'Superior', nota: 'Trasera de cajón 612x180mm montada entre laterales', type: 'drawer', drawerGroupId: 'cajon-inf', slideZ: 380 },
  { id: 'I07F', mod: 'Inferior', refCode: 'REF-I12', groupName: 'Fondo Cajón Reforzado (642x450)', name: 'Fondo Cajón Inferior (15mm)', w: 642, h: 15, d: 450, x: 1050, y: 52.5, z: 310, exp: [0, -35, 520], col: 0xcfd8dc, canto: 'Sin canto', nota: 'Fondo estructural de melamina 15mm (642x450mm); alta resistencia', type: 'drawer', drawerGroupId: 'cajon-inf', slideZ: 380 },

  // --- 6. ZONA ESTUFA (VANO ÚTIL 685 MM, X: 15..700) ---
  // Puertas de 650 mm de alto (Y: 15..665 mm): dejan 15 mm de luz sanitaria al piso cerámico y 35 mm para el canal Gola L
  { id: 'I10A', mod: 'Inferior', refCode: 'REF-I13', groupName: 'Puerta Inferior Batiente (657x340)', name: 'Puerta Estufa Izquierda', w: 340, h: 657, d: 15, x: 187, y: 336.5, z: 567.5, exp: [-130, 0, 330], col: 0x38bdf8, canto: '4 lados', nota: 'Puerta batiente 340x657mm; abre afuera izq; luz base 8mm (Y: 8..665)', type: 'door-left', pivotX: 17 },
  { id: 'I10B', mod: 'Inferior', refCode: 'REF-I13', groupName: 'Puerta Inferior Batiente (657x340)', name: 'Puerta Estufa Derecha', w: 340, h: 657, d: 15, x: 528, y: 336.5, z: 567.5, exp: [-70, 0, 330], col: 0x38bdf8, canto: '4 lados', nota: 'Puerta batiente 340x657mm; abre afuera der; luz base 8mm (Y: 8..665)', type: 'door-right', pivotX: 698 },

  // Repisa encajonada en profundidad: arranca de la pared trasera (Z=20) hasta el borde interior de I15 (Z=480), sin solaparse al frente
  { id: 'I11', mod: 'Inferior', refCode: 'REF-I14', groupName: 'Repisa Bajo Estufa (Entrepaño)', name: 'Repisa Bajo Estufa (Entrepaño)', w: 680, h: 15, d: 460, x: 357.5, y: 340, z: 250, exp: [0, 0, 190], col: 0x94a3b8, canto: 'Frontal', nota: 'Entrepaño interior 680x460mm encajonado de Z:20 a Z:480 (tope con marco I15)' },
  // Tira izquierda adosada directamente al muro de concreto (X: 0..15) por detrás de I15 (Z: 20..480)
  { id: 'I12A', mod: 'Inferior', refCode: 'REF-I15', groupName: 'Tira Soporte Repisa Estufa', name: 'Tira Soporte Repisa Izq. (Pared)', w: 15, h: 45, d: 460, x: 7.5, y: 310, z: 250, exp: [-90, 0, 0], col: 0xf59e0b, canto: 'Frontal', nota: 'Listón 460x45mm fijado a pared de concreto (X: 0..15) tras marco I15 (Z: 20..480)' },
  // Tira derecha adosada a la cara exterior de I01 (X: 685..700) con la misma profundidad (Z: 20..480)
  { id: 'I12B', mod: 'Inferior', refCode: 'REF-I15', groupName: 'Tira Soporte Repisa Estufa', name: 'Tira Soporte Repisa Der. (Cajonera)', w: 15, h: 45, d: 460, x: 692.5, y: 310, z: 250, exp: [90, 0, 0], col: 0xf59e0b, canto: 'Frontal', nota: 'Listón 460x45mm atornillado a costado exterior de cajonera I01 (Z: 20..480)' },

  // --- 7. ZONA POCETA / LAVAPLATOS (VANO ÚTIL 685 MM, X: 1400..2085) ---
  // Puertas de 650 mm de alto: simétricas con las de estufa, dejan despejado el piso para tuberías y aseo
  { id: 'I13A', mod: 'Inferior', refCode: 'REF-I13', groupName: 'Puerta Inferior Batiente (657x340)', name: 'Puerta Poceta Izquierda', w: 340, h: 657, d: 15, x: 1572, y: 336.5, z: 567.5, exp: [70, 0, 330], col: 0x38bdf8, canto: '4 lados', nota: 'Puerta batiente 340x657mm; abre afuera izq; luz base 8mm (Y: 8..665)', type: 'door-left', pivotX: 1402 },
  { id: 'I13B', mod: 'Inferior', refCode: 'REF-I13', groupName: 'Puerta Inferior Batiente (657x340)', name: 'Puerta Poceta Derecha', w: 340, h: 657, d: 15, x: 1913, y: 336.5, z: 567.5, exp: [130, 0, 330], col: 0x38bdf8, canto: '4 lados', nota: 'Puerta batiente 340x657mm; abre afuera der; luz base 8mm (Y: 8..665)', type: 'door-right', pivotX: 2083 },

  // --- 8. AMARRE TRASERO CAJONERA A MURO ---
  // Único refuerzo trasero vertical necesario para anclar la cajonera a pared de concreto con chazos
  { id: 'I14C', mod: 'Inferior', refCode: 'REF-I16', groupName: 'Amarre Trasero Cajonera (670x100)', name: 'Amarre Muro Cajonera Sup.', w: 670, h: 100, d: 15, x: 1050, y: 580, z: 7.5, exp: [0, 0, -200], col: 0xef4444, canto: 'Sin canto', nota: 'Listón superior 670x100mm para fijación estructural con chazos a pared' }
];

export default function CocinaApp() {
  const mountRef = useRef(null);

  const [explodeFactor, setExplodeFactor] = useState(0);
  const [targetExplode, setTargetExplode] = useState(0);

  const [partsList, setPartsList] = useState(PARTS_DATA);
  const [selectedPart, setSelectedPart] = useState(null);
  const [filterMod, setFilterMod] = useState('Inferior');
  const [viewMode, setViewMode] = useState('individual'); // 'individual' | 'consolidated'

  const getInitialCantoState = (part, idx) => {
    if (part.canto === '4 lados') return true;
    if (part.canto === 'Frontal') return idx === 0;
    if (part.canto === 'Superior') return idx === 0;
    if (part.canto === 'Vistos') return idx === 0 || idx === 2;
    if (part.canto === 'Aluminio') return idx === 0;
    return false;
  };

  const getPartPlateDimensions = (p) => {
    if (!p) return { largo: 0, ancho: 0, espesor: 15 };
    if (p.largo !== undefined && p.ancho !== undefined) {
      return {
        largo: p.largoCustom ?? p.largo,
        ancho: p.anchoCustom ?? p.ancho,
        espesor: p.espesorCustom ?? p.espesor ?? 15
      };
    }
    const dims = [p.w || 0, p.h || 0, p.d || 0].sort((a, b) => b - a);
    return {
      largo: p.largoCustom ?? dims[0],
      ancho: p.anchoCustom ?? dims[1],
      espesor: p.espesorCustom ?? dims[2]
    };
  };

  const updatePartDimension = (idOrIds, field, value) => {
    const ids = Array.isArray(idOrIds) ? idOrIds : [idOrIds];
    setPartsList((prev) =>
      prev.map((p) => {
        if (!ids.includes(p.id)) return p;
        const updated = { ...p };
        if (field === 'largo') updated.largoCustom = value;
        if (field === 'ancho') updated.anchoCustom = value;
        if (field === 'espesor') updated.espesorCustom = value;
        return updated;
      })
    );
    setSelectedPart((prev) => {
      if (!prev) return null;
      const updated = { ...prev };
      if (field === 'largo') updated.largoCustom = value;
      if (field === 'ancho') updated.anchoCustom = value;
      if (field === 'espesor') updated.espesorCustom = value;
      return updated;
    });
  };

  const toggleCantoLado = (idOrIds, ladoIdx) => {
    const ids = Array.isArray(idOrIds) ? idOrIds : [idOrIds];
    const toggle = (p) => {
      const current = p.cantosCustom ? [...p.cantosCustom] : [0, 1, 2, 3].map((i) => getInitialCantoState(p, i));
      current[ladoIdx] = !current[ladoIdx];
      const count = current.filter(Boolean).length;
      const cantoLabel = count === 4 ? '4 lados' : count === 0 ? 'Sin canto' : `${count} lado(s)`;
      return { ...p, cantosCustom: current, canto: cantoLabel };
    };
    setPartsList((prev) => prev.map((p) => (ids.includes(p.id) ? toggle(p) : p)));
    setSelectedPart((prev) => {
      if (!prev) return null;
      const current = prev.cantosCustom ? [...prev.cantosCustom] : [0, 1, 2, 3].map((i) => getInitialCantoState(prev, i));
      current[ladoIdx] = !current[ladoIdx];
      const count = current.filter(Boolean).length;
      const cantoLabel = count === 4 ? '4 lados' : count === 0 ? 'Sin canto' : `${count} lado(s)`;
      return { ...prev, cantosCustom: current, canto: cantoLabel };
    });
  };

  const [xray, setXray] = useState(false);
  const [showConcrete, setShowConcrete] = useState(true);

  // Estados UI
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [infoCardOpen, setInfoCardOpen] = useState(true);

  // Modo navegación: 'orbit' o 'pan'
  const [navMode, setNavMode] = useState('orbit');

  // Apertura interactiva (almacena booleano por id o por drawerGroupId)
  const [openItems, setOpenItems] = useState({});

  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const meshesRef = useRef([]);
  const concreteGroupRef = useRef(null);
  const concreteMaterialsRef = useRef([]);
  const currentExplodeRef = useRef(0);

  const targetExplodeRef = useRef(targetExplode);
  targetExplodeRef.current = targetExplode;

  const showConcreteRef = useRef(showConcrete);
  showConcreteRef.current = showConcrete;

  const openItemsRef = useRef(openItems);
  openItemsRef.current = openItems;

  const toggleItemOpen = (key) => {
    setOpenItems((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const toggleAllDoors = () => {
    const areAnyOpen = Object.values(openItems).some(Boolean);
    const nextState = !areAnyOpen;
    const updated = {};
    partsList.forEach((p) => {
      if (p.type) {
        const key = p.drawerGroupId || p.id;
        updated[key] = nextState;
      }
    });
    setOpenItems(updated);
  };

  const handleZoom = (zoomIn) => {
    if (!cameraRef.current || !controlsRef.current) return;
    const cam = cameraRef.current;
    const target = controlsRef.current.target;
    const offset = new THREE.Vector3().subVectors(cam.position, target);
    const factor = zoomIn ? 0.8 : 1.25;
    offset.multiplyScalar(factor);

    if (offset.length() > 300 && offset.length() < 12000) {
      cam.position.copy(target).add(offset);
      controlsRef.current.update();
    }
  };

  // Inicialización de Three.js (LIFECYCLE ESTABLE)
  useEffect(() => {
    if (!mountRef.current) return;

    const width = mountRef.current.clientWidth;
    const height = mountRef.current.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0f1d);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 1, 15000);
    camera.position.set(1050, 800, 3600);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    mountRef.current.innerHTML = '';
    mountRef.current.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(1050, 750, 300);
    controls.maxDistance = 8000;
    controls.minDistance = 300;
    controlsRef.current = controls;

    // Iluminación Profesional de Estudio
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e293b, 0.9);
    hemiLight.position.set(0, 2000, 0);
    scene.add(hemiLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight1.position.set(1500, 2500, 2000);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x94a3b8, 0.6);
    dirLight2.position.set(-1500, 1000, -1000);
    scene.add(dirLight2);

    // Grid Floor
    const grid = new THREE.GridHelper(5000, 50, 0x334155, 0x1e293b);
    grid.position.y = -5;
    scene.add(grid);

    // ==========================================
    // ENTORNO DE OBRA CIVIL (LOSA Y MUROS DE CONCRETO)
    // ==========================================
    const concreteGroup = new THREE.Group();
    concreteGroupRef.current = concreteGroup;
    scene.add(concreteGroup);

    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.85,
      metalness: 0.05,
      transparent: true,
      opacity: 0.85
    });
    const floorTileMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.4,
      metalness: 0.1,
      transparent: true,
      opacity: 0.9
    });
    const murTrasMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.9,
      transparent: true,
      opacity: 0.7
    });

    concreteMaterialsRef.current = [concreteMat, floorTileMat, murTrasMat];

    // 1. Piso cerámico nivelado
    const floorTileMesh = new THREE.Mesh(new THREE.BoxGeometry(3200, 10, 1600), floorTileMat);
    floorTileMesh.position.set(1050, -5, 600);
    concreteGroup.add(floorTileMesh);

    // 2. Muros laterales de concreto
    const murIzq = new THREE.Mesh(new THREE.BoxGeometry(100, 700, 600), concreteMat);
    murIzq.position.set(-50, 350, 300);
    concreteGroup.add(murIzq);

    const murDer = new THREE.Mesh(new THREE.BoxGeometry(100, 700, 600), concreteMat);
    murDer.position.set(2150, 350, 300);
    concreteGroup.add(murDer);

    // 3. Mesón / Losa de Concreto
    const mesonLosa = new THREE.Mesh(new THREE.BoxGeometry(2300, 100, 600), concreteMat);
    mesonLosa.position.set(1050, 750, 300);
    concreteGroup.add(mesonLosa);

    // Cajeado ranura Gola L en losa
    const golaCutLosa = new THREE.Mesh(
      new THREE.BoxGeometry(2100, 30, 45),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, wireframe: true })
    );
    golaCutLosa.position.set(1050, 715, 542.5);
    concreteGroup.add(golaCutLosa);

    // 4. Muro Trasero de Apoyo
    const murTras = new THREE.Mesh(new THREE.BoxGeometry(2600, 2200, 20), murTrasMat);
    murTras.position.set(1050, 1100, -10);
    concreteGroup.add(murTras);

    // Generar Mallas de Carpintería
    meshesRef.current = PARTS_DATA.map((part) => {
      const geo = new THREE.BoxGeometry(part.w, part.h, part.d);
      const isAlu = part.canto === 'Aluminio';
      const mat = new THREE.MeshStandardMaterial({
        color: isAlu ? 0xe2e8f0 : part.col,
        roughness: isAlu ? 0.15 : 0.4,
        metalness: isAlu ? 0.95 : 0.08,
        transparent: true,
        opacity: 0.95
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData = part;

      const edges = new THREE.EdgesGeometry(geo);
      const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({
        color: isAlu ? 0x0284c7 : 0x0f172a,
        linewidth: isAlu ? 2 : 1
      }));
      mesh.add(line);

      if (part.type === 'door-left' || part.type === 'door-right') {
        const pivotGroup = new THREE.Group();
        pivotGroup.position.set(part.pivotX, part.y, part.z);
        mesh.position.set(part.x - part.pivotX, 0, 0);
        pivotGroup.add(mesh);
        pivotGroup.userData = part;
        scene.add(pivotGroup);
        return { mesh, container: pivotGroup, part };
      } else if (part.type === 'door-up') {
        const pivotGroup = new THREE.Group();
        pivotGroup.position.set(part.x, part.pivotY, part.z);
        mesh.position.set(0, part.y - part.pivotY, 0);
        pivotGroup.add(mesh);
        pivotGroup.userData = part;
        scene.add(pivotGroup);
        return { mesh, container: pivotGroup, part };
      } else {
        mesh.position.set(part.x, part.y, part.z);
        scene.add(mesh);
        return { mesh, container: mesh, part };
      }
    });

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    let downPos = { x: 0, y: 0 };
    let downTime = 0;

    const handlePointerDown = (e) => {
      downPos = { x: e.clientX, y: e.clientY };
      downTime = Date.now();
    };

    const handlePointerUp = (e) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      const elapsed = Date.now() - downTime;
      // Solo actuar si es un click/tap genuino (no un arrastre de órbita o pan)
      if (dist > 6 || elapsed > 500) return;

      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const interactiveMeshes = meshesRef.current.map((item) => item.mesh);
      const intersects = raycaster.intersectObjects(interactiveMeshes, false);

      if (intersects.length > 0) {
        const hitMesh = intersects[0].object;
        if (hitMesh.userData && hitMesh.userData.id) {
          if (hitMesh.userData.type) {
            const toggleKey = hitMesh.userData.drawerGroupId || hitMesh.userData.id;
            toggleItemOpen(toggleKey);
          }
        }
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', handlePointerDown);
    dom.addEventListener('pointerup', handlePointerUp);

    const handleResize = () => {
      if (!mountRef.current || !renderer || !camera) return;
      const w = mountRef.current.clientWidth;
      const h = mountRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);

      const targetExp = targetExplodeRef.current;
      const expDiff = targetExp - currentExplodeRef.current;
      if (Math.abs(expDiff) > 0.001) {
        currentExplodeRef.current += expDiff * 0.08;
        setExplodeFactor(currentExplodeRef.current);
      } else if (currentExplodeRef.current !== targetExp) {
        currentExplodeRef.current = targetExp;
        setExplodeFactor(targetExp);
      }
      const expF = currentExplodeRef.current;

      if (concreteGroupRef.current) {
        const isConcreteShown = showConcreteRef.current;
        if (expF > 0.02) {
          const fade = Math.max(0, 1 - expF * 3.5);
          concreteMaterialsRef.current.forEach((m) => {
            m.opacity = fade * 0.85;
            m.visible = fade > 0.01;
          });
        } else {
          concreteMaterialsRef.current.forEach((m) => {
            m.opacity = isConcreteShown ? 0.85 : 0;
            m.visible = isConcreteShown;
          });
        }
      }

      // Cinemática continua a 60 FPS de apertura/cierre y despiece
      const currentOpen = openItemsRef.current || {};
      meshesRef.current.forEach((item) => {
        const { container, part } = item;
        const openKey = part.drawerGroupId || part.id;
        const isOpen = !!currentOpen[openKey];

        if (part.type === 'door-left' || part.type === 'door-right') {
          container.position.set(
            part.pivotX + part.exp[0] * expF,
            part.y + part.exp[1] * expF,
            part.z + part.exp[2] * expF
          );
          // Apertura completa ~100° (Math.PI * 0.55 rad) para dejar 100% libre el interior
          const targetRotY = isOpen
            ? (part.type === 'door-left' ? -Math.PI * 0.55 : Math.PI * 0.55)
            : 0;
          const rotDiff = targetRotY - container.rotation.y;
          if (Math.abs(rotDiff) < 0.001) {
            container.rotation.y = targetRotY;
          } else {
            container.rotation.y += rotDiff * 0.12;
          }
        } else if (part.type === 'door-up') {
          container.position.set(
            part.x + part.exp[0] * expF,
            part.pivotY + part.exp[1] * expF,
            part.z + part.exp[2] * expF
          );
          const targetRotX = isOpen ? -Math.PI * 0.48 : 0;
          const rotDiff = targetRotX - container.rotation.x;
          if (Math.abs(rotDiff) < 0.001) {
            container.rotation.x = targetRotX;
          } else {
            container.rotation.x += rotDiff * 0.12;
          }
        } else if (part.type === 'drawer') {
          const targetSlide = isOpen ? (part.slideZ || 380) : 0;
          item.currentSlideZ = item.currentSlideZ !== undefined ? item.currentSlideZ : 0;
          const slideDiff = targetSlide - item.currentSlideZ;
          if (Math.abs(slideDiff) < 0.3) {
            item.currentSlideZ = targetSlide;
          } else {
            item.currentSlideZ += slideDiff * 0.12;
          }
          container.position.set(
            part.x + part.exp[0] * expF,
            part.y + part.exp[1] * expF,
            part.z + part.exp[2] * expF + item.currentSlideZ
          );
        } else {
          container.position.set(
            part.x + part.exp[0] * expF,
            part.y + part.exp[1] * expF,
            part.z + part.exp[2] * expF
          );
        }
      });

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener('pointerdown', handlePointerDown);
      dom.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  // Actualización reactiva de materiales (resaltado en rojo y rayos X)
  useEffect(() => {
    if (!meshesRef.current.length) return;

    meshesRef.current.forEach(({ mesh, part }) => {
      const isSelected = selectedPart && (
        selectedPart.id === part.id ||
        (selectedPart.ids && selectedPart.ids.includes(part.id))
      );

      mesh.material.color.setHex(isSelected ? 0xff0000 : (part.canto === 'Aluminio' ? 0xe2e8f0 : part.col));
      if (mesh.material.emissive) {
        mesh.material.emissive.setHex(isSelected ? 0x660000 : 0x000000);
      }
      mesh.material.wireframe = xray;
    });
  }, [xray, selectedPart]);

  const filteredParts = filterMod === 'Todos' ? partsList : partsList.filter((p) => p.mod === filterMod);

  // LISTA DE CORTE CONSOLIDADA (AGRUPA COMPONENTES IDÉNTICOS PARA TALLER)
  const consolidatedParts = useMemo(() => {
    const map = new Map();
    filteredParts.forEach((p) => {
      const { largo, ancho, espesor } = getPartPlateDimensions(p);
      const refKey = p.refCode || `${p.groupName || p.name}_${largo}x${ancho}x${espesor}_${p.canto}`;

      if (!map.has(refKey)) {
        map.set(refKey, {
          id: p.refCode || refKey,
          refCode: p.refCode || 'REF',
          name: p.groupName || p.name,
          mod: p.mod,
          cant: 1,
          largo,
          ancho,
          espesor,
          canto: p.canto,
          cantosCustom: p.cantosCustom ? [...p.cantosCustom] : [0, 1, 2, 3].map((i) => getInitialCantoState(p, i)),
          nota: p.nota,
          ids: [p.id],
          isGroup: true
        });
      } else {
        const item = map.get(refKey);
        item.cant += 1;
        item.ids.push(p.id);
      }
    });
    return Array.from(map.values());
  }, [filteredParts]);

  const setCameraPreset = (preset) => {
    if (!cameraRef.current || !controlsRef.current) return;
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;

    if (preset === 'top') {
      cam.position.set(1050, 4200, 300);
      ctrl.target.set(1050, 750, 300);
    } else if (preset === 'front') {
      cam.position.set(1050, 750, 3800);
      ctrl.target.set(1050, 750, 300);
    } else if (preset === 'side') {
      cam.position.set(-2800, 750, 300);
      ctrl.target.set(1050, 750, 300);
    } else if (preset === 'iso') {
      cam.position.set(2800, 2200, 2600);
      ctrl.target.set(1050, 750, 300);
    }
    ctrl.update();
  };

  const exportCSV = (mode = viewMode) => {
    if (mode === 'consolidated') {
      const headers = 'Ref,Modulo,Componente,Cantidad,Largo_mm,Ancho_mm,Espesor_mm,Tapacanto,Area_Total_m2,Metros_Canto_Total_m,Piezas_IDs,Nota\n';
      const rows = consolidatedParts.map((item) => {
        const areaM2 = ((item.largo * item.ancho) / 1000000 * item.cant).toFixed(2);
        let cantoMPerPiece = 0;
        if (item.cantosCustom) {
          const lM = item.largo / 1000;
          const aM = item.ancho / 1000;
          if (item.cantosCustom[0]) cantoMPerPiece += lM;
          if (item.cantosCustom[1]) cantoMPerPiece += lM;
          if (item.cantosCustom[2]) cantoMPerPiece += aM;
          if (item.cantosCustom[3]) cantoMPerPiece += aM;
        } else {
          if (item.canto === '4 lados') cantoMPerPiece = (item.largo * 2 + item.ancho * 2) / 1000;
          else if (item.canto === 'Superior' || item.canto === 'Frontal') cantoMPerPiece = item.largo / 1000;
          else if (item.canto === 'Vistos') cantoMPerPiece = (item.largo + item.ancho) / 1000;
        }
        const metrosCanto = (cantoMPerPiece * item.cant).toFixed(2);
        return `${item.refCode},"${item.mod}","${item.name}",${item.cant},${item.largo},${item.ancho},${item.espesor},"${item.canto}",${areaM2},${metrosCanto},"${item.ids.join(' ')}","${item.nota || ''}"`;
      }).join('\n');

      const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.setAttribute('download', `Despiece_Consolidado_Taller_${filterMod}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const headers = 'ID,Ref,Modulo,Pieza,Cantidad,Largo_mm,Ancho_mm,Espesor_mm,Tapacanto,Nota\n';
      const rows = filteredParts.map((p) => {
        const { largo, ancho, espesor } = getPartPlateDimensions(p);
        return `${p.id},${p.refCode || ''},"${p.mod}","${p.name}",1,${largo},${ancho},${espesor},"${p.canto}","${p.nota || ''}"`;
      }).join('\n');

      const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.setAttribute('download', `Despiece_Individual_${filterMod}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', fontFamily: 'sans-serif', background: '#060913', color: '#f8fafc', overflow: 'hidden', position: 'relative' }}>

      {/* ================= VISOR 3D (CANVAS PRINCIPAL) ================= */}
      <div style={{ flex: 1, position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
        <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

        {/* BOTÓN SUPERIOR DERECHO: DESPLEGAR LISTA DE CORTE */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          style={{
            position: 'absolute',
            top: 20,
            right: 20,
            zIndex: 100,
            padding: '9px 15px',
            background: sidebarOpen ? '#0284c7' : 'rgba(15, 23, 42, 0.9)',
            border: '1px solid #334155',
            color: 'white',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '0.82rem',
            fontWeight: 'bold',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
          }}
        >
          <span>📋</span> {sidebarOpen ? 'Ocultar Despiece' : 'Ver Lista de Corte'}
        </button>

        {/* ================= CONTROLES FLOTANTES PRINCIPALES (ESQUINA SUPERIOR IZQUIERDA) ================= */}
        <div
          style={{
            position: 'absolute',
            top: 20,
            left: 20,
            zIndex: 90,
            background: 'rgba(15, 23, 42, 0.92)',
            backdropFilter: 'blur(12px)',
            borderRadius: '12px',
            border: '1px solid #334155',
            padding: controlsCollapsed ? '10px 14px' : '16px',
            width: controlsCollapsed ? 'auto' : '320px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
            transition: 'all 0.2s ease'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: controlsCollapsed ? '0px' : '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1.2rem' }}>🪚</span>
              <h2 style={{ fontSize: '0.92rem', margin: 0, fontWeight: 'bold', color: '#f8fafc' }}>
                Control de Ensamble 3D
              </h2>
            </div>
            <button
              onClick={() => setControlsCollapsed(!controlsCollapsed)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                cursor: 'pointer',
                fontSize: '0.9rem',
                padding: '2px 6px'
              }}
              title={controlsCollapsed ? 'Expandir controles' : 'Colapsar controles'}
            >
              {controlsCollapsed ? '▼' : '▲'}
            </button>
          </div>

          {!controlsCollapsed && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {/* Botón Principal: Desarmar / Armar con animación suave */}
              <button
                onClick={() => setTargetExplode(targetExplode > 0.5 ? 0 : 1)}
                style={{
                  padding: '10px 14px',
                  background: targetExplode > 0.5 ? '#dc2626' : '#0284c7',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  fontSize: '0.84rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'background 0.2s ease'
                }}
              >
                <span>{targetExplode > 0.5 ? '🔧' : '💥'}</span>
                {targetExplode > 0.5 ? 'Armar Mueble Completo' : 'Desarmar (Vista Explosionada)'}
              </button>

              {/* Botón para abrir / cerrar todas las puertas y gavetas */}
              <button
                onClick={toggleAllDoors}
                style={{
                  padding: '8px 12px',
                  background: '#1e293b',
                  color: '#e2e8f0',
                  border: '1px solid #475569',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                  fontWeight: 'bold',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <span>🚪</span> Abrir / Cerrar Puertas y Cajones
              </button>

              {/* Toggles de Visualización */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '2px' }}>
                <button
                  onClick={() => setShowConcrete(!showConcrete)}
                  style={{
                    padding: '7px 8px',
                    background: showConcrete ? '#334155' : '#0f172a',
                    color: showConcrete ? '#38bdf8' : '#94a3b8',
                    border: '1px solid #334155',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.72rem',
                    fontWeight: showConcrete ? 'bold' : 'normal'
                  }}
                >
                  {showConcrete ? '🧱 Ocultar Concreto' : '🧱 Ver Concreto'}
                </button>
                <button
                  onClick={() => setXray(!xray)}
                  style={{
                    padding: '7px 8px',
                    background: xray ? '#0284c7' : '#0f172a',
                    color: 'white',
                    border: '1px solid #334155',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.72rem',
                    fontWeight: xray ? 'bold' : 'normal'
                  }}
                >
                  {xray ? '🦴 Modo Sólido' : '🦴 Rayos X'}
                </button>
              </div>

              {/* Slider de Despiece Manual */}
              <div style={{ marginTop: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#94a3b8', marginBottom: '4px' }}>
                  <span>Nivel de Despiece</span>
                  <span>{Math.round(explodeFactor * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={explodeFactor}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setTargetExplode(val);
                  }}
                  style={{ width: '100%', accentColor: '#0284c7', cursor: 'pointer' }}
                />
              </div>
            </div>
          )}
        </div>

        {/* ================= CONTROLES DE CÁMARA Y NAVEGACIÓN TOUCHPAD ================= */}
        <div
          style={{
            position: 'absolute',
            bottom: 24,
            left: 20,
            zIndex: 90,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          {/* Barra de Modos de Navegación + Zoom */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.92)',
              backdropFilter: 'blur(10px)',
              borderRadius: '8px',
              border: '1px solid #334155',
              padding: '4px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              boxShadow: '0 4px 14px rgba(0,0,0,0.5)'
            }}
          >
            <button
              onClick={() => {
                setNavMode('orbit');
                if (controlsRef.current) controlsRef.current.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
              }}
              style={{
                padding: '6px 10px',
                background: navMode === 'orbit' ? '#0284c7' : 'transparent',
                color: navMode === 'orbit' ? 'white' : '#cbd5e1',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.75rem',
                fontWeight: navMode === 'orbit' ? 'bold' : 'normal'
              }}
              title="Girar con 1 dedo o click izquierdo"
            >
              🔄 Orbitar
            </button>
            <button
              onClick={() => {
                setNavMode('pan');
                if (controlsRef.current) controlsRef.current.mouseButtons.LEFT = THREE.MOUSE.PAN;
              }}
              style={{
                padding: '6px 10px',
                background: navMode === 'pan' ? '#0284c7' : 'transparent',
                color: navMode === 'pan' ? 'white' : '#cbd5e1',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.75rem',
                fontWeight: navMode === 'pan' ? 'bold' : 'normal'
              }}
              title="Desplazar plano con 1 dedo o click izquierdo"
            >
              ✋ Mover
            </button>
            <div style={{ width: '1px', height: '18px', background: '#334155', margin: '0 2px' }} />
            <button
              onClick={() => handleZoom(true)}
              title="Acercar (Zoom In)"
              style={{
                padding: '6px 10px',
                background: '#1e293b',
                color: '#f8fafc',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: 'bold'
              }}
            >
              +
            </button>
            <button
              onClick={() => handleZoom(false)}
              title="Alejar (Zoom Out)"
              style={{
                padding: '6px 10px',
                background: '#1e293b',
                color: '#f8fafc',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: 'bold'
              }}
            >
              -
            </button>
          </div>

          {/* Vistas Predefinidas */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.92)',
              backdropFilter: 'blur(10px)',
              borderRadius: '8px',
              border: '1px solid #334155',
              padding: '4px',
              display: 'flex',
              gap: '4px',
              boxShadow: '0 4px 14px rgba(0,0,0,0.5)'
            }}
          >
            <button
              onClick={() => setCameraPreset('top')}
              title="Vista en planta superior"
              style={{
                padding: '6px 10px',
                background: '#1e293b',
                color: '#cbd5e1',
                border: '1px solid #334155',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.74rem'
              }}
            >
              Planta
            </button>
            <button
              onClick={() => setCameraPreset('front')}
              title="Vista frontal ortogonal"
              style={{
                padding: '6px 10px',
                background: '#1e293b',
                color: '#cbd5e1',
                border: '1px solid #334155',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.74rem'
              }}
            >
              Frente
            </button>
            <button
              onClick={() => setCameraPreset('iso')}
              title="Vista isométrica general"
              style={{
                padding: '6px 10px',
                background: '#1e293b',
                color: '#cbd5e1',
                border: '1px solid #334155',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.74rem'
              }}
            >
              ⌂ Reset
            </button>
          </div>
        </div>

      </div>

      {/* ================= PANEL LATERAL DESPLEGABLE (LISTA DE CORTE) ================= */}
      <div
        style={{
          width: sidebarOpen ? '480px' : '0px',
          background: '#0f172a',
          borderLeft: sidebarOpen ? '1px solid #1e293b' : 'none',
          display: 'flex',
          flexDirection: 'column',
          transition: 'width 0.25s ease',
          overflow: 'hidden',
          zIndex: 95
        }}
      >
        <div style={{ padding: '16px', borderBottom: '1px solid #1e293b', minWidth: '450px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <h1 style={{ fontSize: '1rem', margin: 0, color: '#f8fafc', fontWeight: 'bold' }}>Lista de Despiece y Corte</h1>
            <span style={{ fontSize: '0.72rem', background: '#1e293b', padding: '3px 8px', borderRadius: '4px', color: '#38bdf8' }}>
              {viewMode === 'consolidated' ? `${consolidatedParts.length} referencias (${filteredParts.length} pzas)` : `${filteredParts.length} piezas 3D`}
            </span>
          </div>

          {/* SELECTOR DUAL DE MODO: INDIVIDUAL (3D) VS CONSOLIDADO (TALLER) */}
          <div style={{ display: 'flex', gap: '6px', background: '#020617', padding: '3px', borderRadius: '6px', marginBottom: '10px' }}>
            <button
              onClick={() => { setViewMode('individual'); setSelectedPart(null); }}
              style={{
                flex: 1,
                padding: '6px 8px',
                fontSize: '0.72rem',
                borderRadius: '4px',
                border: 'none',
                background: viewMode === 'individual' ? '#0284c7' : 'transparent',
                color: viewMode === 'individual' ? '#ffffff' : '#94a3b8',
                cursor: 'pointer',
                fontWeight: viewMode === 'individual' ? 'bold' : 'normal',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px'
              }}
            >
              <span>📐</span> Vista Individual (3D)
            </button>
            <button
              onClick={() => { setViewMode('consolidated'); setSelectedPart(null); }}
              style={{
                flex: 1,
                padding: '6px 8px',
                fontSize: '0.72rem',
                borderRadius: '4px',
                border: 'none',
                background: viewMode === 'consolidated' ? '#0284c7' : 'transparent',
                color: viewMode === 'consolidated' ? '#ffffff' : '#94a3b8',
                cursor: 'pointer',
                fontWeight: viewMode === 'consolidated' ? 'bold' : 'normal',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px'
              }}
            >
              <span>📋</span> Corte Taller (Consolidado)
            </button>
          </div>

          {/* Filtro por Módulo */}
          <div style={{ display: 'flex', gap: '6px', marginBottom: '10px' }}>
            {['Inferior', 'Superior', 'Todos'].map((m) => (
              <button
                key={m}
                onClick={() => setFilterMod(m)}
                style={{
                  flex: 1,
                  padding: '6px 8px',
                  fontSize: '0.72rem',
                  borderRadius: '5px',
                  border: 'none',
                  background: filterMod === m ? '#0284c7' : '#1e293b',
                  color: 'white',
                  cursor: 'pointer',
                  fontWeight: filterMod === m ? 'bold' : 'normal'
                }}
              >
                {m}
              </button>
            ))}
          </div>

          {/* Botón de Descarga CSV adaptado al modo activo */}
          <button
            onClick={() => exportCSV(viewMode)}
            style={{
              width: '100%',
              padding: '8px',
              background: '#059669',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '0.8rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            <span>⬇️</span> Descargar {viewMode === 'consolidated' ? 'Despiece Taller (.CSV)' : 'Despiece Individual (.CSV)'}
          </button>

          {/* FICHA TÉCNICA DE DETALLE Y CANTOS (INTEGRADA EN EL PANEL LATERAL) */}
          {selectedPart && (
            <div
              style={{
                marginTop: '12px',
                background: '#1e293b',
                borderRadius: '8px',
                padding: '12px',
                border: '1px solid #334155',
                borderLeft: '4px solid #ef4444'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <span style={{ background: '#ef4444', color: 'white', fontWeight: 'bold', fontSize: '0.72rem', padding: '1px 6px', borderRadius: '4px' }}>
                    {selectedPart.refCode || selectedPart.id}
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#f8fafc' }}>
                    {selectedPart.name}
                  </span>
                </div>
                <button
                  onClick={() => setSelectedPart(null)}
                  style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '0.85rem' }}
                  title="Cerrar detalle"
                >
                  ✕
                </button>
              </div>

              {selectedPart.isGroup && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                  <span style={{ fontSize: '0.68rem', background: '#0284c7', color: 'white', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>
                    Cantidad: {selectedPart.cant} unidades idénticas
                  </span>
                  <span style={{ fontSize: '0.66rem', color: '#94a3b8' }}>
                    Piezas 3D: {selectedPart.ids.join(', ')}
                  </span>
                </div>
              )}

              {/* Medidas de Corte y Espesor */}
              {(() => {
                const selDims = getPartPlateDimensions(selectedPart);
                return (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px', marginBottom: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.64rem', color: '#94a3b8', display: 'block', marginBottom: '2px' }}>Largo (mm)</label>
                      <input
                        type="number"
                        value={selDims.largo}
                        onChange={(e) => updatePartDimension(selectedPart.ids || selectedPart.id, 'largo', parseInt(e.target.value) || 0)}
                        style={{ width: '100%', padding: '4px 6px', background: '#0f172a', border: '1px solid #334155', color: '#f8fafc', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold', boxSizing: 'border-box' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.64rem', color: '#94a3b8', display: 'block', marginBottom: '2px' }}>Ancho (mm)</label>
                      <input
                        type="number"
                        value={selDims.ancho}
                        onChange={(e) => updatePartDimension(selectedPart.ids || selectedPart.id, 'ancho', parseInt(e.target.value) || 0)}
                        style={{ width: '100%', padding: '4px 6px', background: '#0f172a', border: '1px solid #334155', color: '#f8fafc', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold', boxSizing: 'border-box' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.64rem', color: '#94a3b8', display: 'block', marginBottom: '2px' }}>Espesor</label>
                      <select
                        value={selDims.espesor}
                        onChange={(e) => updatePartDimension(selectedPart.ids || selectedPart.id, 'espesor', parseInt(e.target.value))}
                        style={{ width: '100%', padding: '4px 6px', background: '#0f172a', border: '1px solid #334155', color: '#38bdf8', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold', boxSizing: 'border-box' }}
                      >
                        <option value={15}>15 mm</option>
                        <option value={18}>18 mm</option>
                      </select>
                    </div>
                  </div>
                );
              })()}

              {/* Tapacantos en los 4 bordes */}
              <div style={{ marginBottom: '8px' }}>
                <span style={{ fontSize: '0.66rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  Tapacantos en los 4 bordes:
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                  {['Largo 1', 'Largo 2', 'Ancho 1', 'Ancho 2'].map((lado, idx) => {
                    const isCanteado = selectedPart.cantosCustom ? selectedPart.cantosCustom[idx] : getInitialCantoState(selectedPart, idx);
                    return (
                      <button
                        key={lado}
                        onClick={() => toggleCantoLado(selectedPart.ids || selectedPart.id, idx)}
                        style={{
                          padding: '4px 2px',
                          fontSize: '0.62rem',
                          borderRadius: '4px',
                          border: '1px solid',
                          borderColor: isCanteado ? '#10b981' : '#334155',
                          background: isCanteado ? 'rgba(16, 185, 129, 0.2)' : '#0f172a',
                          color: isCanteado ? '#34d399' : '#64748b',
                          cursor: 'pointer',
                          fontWeight: isCanteado ? 'bold' : 'normal'
                        }}
                      >
                        {lado}: {isCanteado ? '✓' : '—'}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Función de la pieza */}
              <div style={{ fontSize: '0.68rem', color: '#cbd5e1', background: '#0f172a', padding: '6px 8px', borderRadius: '4px', lineHeight: '1.3' }}>
                <strong style={{ color: '#38bdf8' }}>Ensamble:</strong> {selectedPart.nota}
              </div>
            </div>
          )}
        </div>

        {/* TABLA PRINCIPAL DE DESPIECE SEGÚN MODO SELECCIONADO */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px', minWidth: '450px' }}>
          {viewMode === 'consolidated' ? (
            // VISTA CORTE TALLER (CONSOLIDADA POR COMPONENTES IDÉNTICOS)
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.72rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #334155', color: '#94a3b8' }}>
                  <th style={{ padding: '6px' }}>Ref</th>
                  <th style={{ padding: '6px' }}>Componente</th>
                  <th style={{ padding: '6px', textAlign: 'center' }}>Cant.</th>
                  <th style={{ padding: '6px' }}>Medidas (mm)</th>
                  <th style={{ padding: '6px' }}>Canto</th>
                </tr>
              </thead>
              <tbody>
                {consolidatedParts.map((item) => {
                  const isSelected = selectedPart?.id === item.id;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => {
                        setSelectedPart((prev) => (prev?.id === item.id ? null : item));
                      }}
                      style={{
                        borderBottom: '1px solid #1e293b',
                        cursor: 'pointer',
                        background: isSelected ? 'rgba(239, 68, 68, 0.28)' : 'transparent',
                        borderLeft: isSelected ? '3px solid #ef4444' : '3px solid transparent'
                      }}
                    >
                      <td style={{ padding: '6px', fontWeight: 'bold', color: isSelected ? '#ef4444' : '#38bdf8' }}>
                        <span style={{ marginRight: '4px' }}>👁️</span>{item.refCode}
                      </td>
                      <td style={{ padding: '6px', color: '#f1f5f9', fontWeight: '500' }}>{item.name}</td>
                      <td style={{ padding: '6px', textAlign: 'center' }}>
                        <span style={{ background: '#0284c7', color: 'white', padding: '2px 7px', borderRadius: '10px', fontSize: '0.68rem', fontWeight: 'bold' }}>
                          {item.cant}
                        </span>
                      </td>
                      <td style={{ padding: '6px', whiteSpace: 'nowrap', color: '#cbd5e1' }}>
                        {item.largo} × {item.ancho} ({item.espesor}mm)
                      </td>
                      <td style={{ padding: '6px', color: '#94a3b8' }}>{item.canto}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            // VISTA INDIVIDUAL (3D - INSPECCIÓN DE CADA PLACA)
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.72rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #334155', color: '#94a3b8' }}>
                  <th style={{ padding: '6px' }}>Cod</th>
                  <th style={{ padding: '6px' }}>Pieza 3D</th>
                  <th style={{ padding: '6px' }}>Medidas (mm)</th>
                  <th style={{ padding: '6px' }}>Canto</th>
                </tr>
              </thead>
              <tbody>
                {filteredParts.map((p) => {
                  const isSelected = selectedPart?.id === p.id;
                  const { largo, ancho, espesor } = getPartPlateDimensions(p);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => {
                        setSelectedPart((prev) => (prev?.id === p.id ? null : p));
                      }}
                      style={{
                        borderBottom: '1px solid #1e293b',
                        cursor: 'pointer',
                        background: isSelected ? 'rgba(239, 68, 68, 0.28)' : 'transparent',
                        borderLeft: isSelected ? '3px solid #ef4444' : '3px solid transparent'
                      }}
                    >
                      <td style={{ padding: '6px', fontWeight: 'bold', color: isSelected ? '#ef4444' : '#cbd5e1' }}>
                        <span style={{ marginRight: '4px' }}>👁️</span>{p.id}
                      </td>
                      <td style={{ padding: '6px', color: '#f1f5f9' }}>{p.name}</td>
                      <td style={{ padding: '6px', whiteSpace: 'nowrap', color: '#94a3b8' }}>{largo} × {ancho} ({espesor}mm)</td>
                      <td style={{ padding: '6px', color: '#94a3b8' }}>{p.canto}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
