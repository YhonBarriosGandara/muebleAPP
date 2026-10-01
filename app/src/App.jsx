import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as XLSX from 'xlsx';

// =========================================================================
// BASE DE DATOS MAESTRA DE DESPIECE TÉCNICO (MILÍMETROS - MELAMINA 15 MM)
// AUDITORÍA MATEMÁTICA ESTRICTA: Cero colisiones, vanos exactos de 2100 x 700 mm
// Retranqueo de gotero: 25 mm (losa 600 mm, frentes en Z = 567.5 mm)
// =========================================================================
const PARTS_DATA = [
  // ==========================================
  // MUEBLE SUPERIOR MONOLÍTICO (2240 x 650 x 320 mm)
  // ==========================================
  { id: 'S01', mod: 'Superior', refCode: 'REF-S01', groupName: 'Techo Corrido Superior', name: 'Cubierta / Techo Corrido', w: 2240, h: 15, d: 320, x: 1120, y: 2127.5, z: 160, exp: [0, 240, 0], col: 0x94a3b8, canto: '1L + 1A', nota: 'Tapa continua superior enteriza (2240mm); cantos frontal y lateral izq. visto' },
  { id: 'S02', mod: 'Superior', refCode: 'REF-S02', groupName: 'Costado Exterior Superior', name: 'Lateral Ext. Izquierdo Visto', w: 15, h: 620, d: 320, x: 7.5, y: 1810, z: 160, exp: [-260, 0, 0], col: 0x64748b, canto: '4 lados', nota: 'Costado exterior visto (Minifix)' },
  // --- MÓDULO CONDIMENTERO EXTRAÍBLE OCULTO (120 MM, X: 0..120) ---
  { id: 'S03', mod: 'Superior', refCode: 'REF-S03', groupName: 'Tabique Divisor Especiero', name: 'Tabique Divisor Condimentero / Campana', w: 15, h: 205, d: 320, x: 112.5, y: 1602.5, z: 160, exp: [-90, 0, 0], col: 0x64748b, canto: 'Frontal', nota: 'Tabique vertical 205mm que aísla el condimentero del nicho de campana' },
  { id: 'S04', mod: 'Superior', refCode: 'REF-S04', groupName: 'Base Fija Nicho Condimentero', name: 'Base Fija Nicho Condimentero', w: 90, h: 15, d: 320, x: 60, y: 1507.5, z: 160, exp: [0, -160, 0], col: 0x475569, canto: 'Frontal', nota: 'Piso fijo del nicho 90x320mm; base de fijación para corredera inferior' },

  // CARRITO EXTRAÍBLE TIPO GOLA CON DOBLE FRENTE Y ESTRUCTURA TIPO CAJONERA:
  // Frente exterior visto solapado (116x230mm, X: 2..118, Y: 1475..1705): tapa cantos de S02 y S03; vuela 25mm abajo
  { id: 'S05A', mod: 'Superior', refCode: 'REF-S11', groupName: 'Frente Condimentero Solapado (230x116)', name: 'Frente Exterior Condimentero Solapado', w: 116, h: 230, d: 15, x: 60, y: 1590, z: 327.5, exp: [0, 0, 480], col: 0x0284c7, canto: '4 lados', nota: 'Frente visto 116x230mm solapado; cubre cantos de S02 y S03 con 2mm de luz; vuelo inferior 25mm gola', type: 'drawer', drawerGroupId: 'condimentero-sup', slideZ: 260 },
  // Contrafrente interior de ensamble de caja
  { id: 'S05T1', mod: 'Superior', refCode: 'REF-S05', groupName: 'Testero Carrito (80x56)', name: 'Contrafrente Interior Carrito', w: 56, h: 80, d: 15, x: 60, y: 1575, z: 302.5, exp: [0, 0, 440], col: 0xe2e8f0, canto: 'Superior', nota: 'Testero frontal interior 80x56mm; fija la caja al frente visto con tornillos ciegos', type: 'drawer', drawerGroupId: 'condimentero-sup', slideZ: 260 },
  // Trasera interior de retención
  { id: 'S05T2', mod: 'Superior', refCode: 'REF-S05', groupName: 'Testero Carrito (80x56)', name: 'Trasera Retención Carrito', w: 56, h: 80, d: 15, x: 60, y: 1575, z: 17.5, exp: [0, 0, 360], col: 0xe2e8f0, canto: 'Superior', nota: 'Tope trasero de retención 80x56mm; evita caídas de frascos hacia atrás al abrir', type: 'drawer', drawerGroupId: 'condimentero-sup', slideZ: 260 },
  // Piso elevado para cámara oculta de corredera (longitud 270mm entre testeros)
  { id: 'S05B', mod: 'Superior', refCode: 'REF-S09', groupName: 'Piso Carrito Condimentero (270x56)', name: 'Piso Carrito Condimentero', w: 56, h: 15, d: 270, x: 60, y: 1542.5, z: 160, exp: [0, -35, 420], col: 0xcfd8dc, canto: 'Sin canto', nota: 'Base interna 270x56mm elevada 20mm; aloja la corredera oculta en el fondo', type: 'drawer', drawerGroupId: 'condimentero-sup', slideZ: 260 },
  // Laterales gemelos de 300mm que ocultan la corredera y hacen de barandilla
  { id: 'S05L1', mod: 'Superior', refCode: 'REF-S10', groupName: 'Costado/Faldón Carrito (300x80)', name: 'Costado Izq. Carrito (300x80)', w: 15, h: 80, d: 300, x: 24.5, y: 1558, z: 160, exp: [-40, 0, 420], col: 0xe2e8f0, canto: '2 Largos', nota: 'Costado lateral izq. 300x80mm; cantos superior e inferior canteados', type: 'drawer', drawerGroupId: 'condimentero-sup', slideZ: 260 },
  { id: 'S05L2', mod: 'Superior', refCode: 'REF-S10', groupName: 'Costado/Faldón Carrito (300x80)', name: 'Costado Der. Carrito (300x80)', w: 15, h: 80, d: 300, x: 95.5, y: 1558, z: 160, exp: [40, 0, 420], col: 0xe2e8f0, canto: '2 Largos', nota: 'Costado lateral der. 300x80mm; cantos superior e inferior canteados', type: 'drawer', drawerGroupId: 'condimentero-sup', slideZ: 260 },
  { id: 'S09', mod: 'Superior', refCode: 'REF-S06', groupName: 'Piso Gabinete Sobre Campana', name: 'Piso Gabinete Unificado (Campana + Especiero)', w: 705, h: 15, d: 320, x: 367.5, y: 1712.5, z: 160, exp: [0, -110, 0], col: 0x64748b, canto: 'Frontal', nota: 'Estante horizontal corrido 705x320mm; techo de especiero y campana' },
  { id: 'S10A', mod: 'Superior', refCode: 'REF-S07', groupName: 'Puerta Superior Campana (355x420)', name: 'Puerta Sup. Campana Izquierda', w: 355, h: 420, d: 15, x: 180.5, y: 1915, z: 327.5, exp: [-60, 0, 320], col: 0x0ea5e9, canto: '4 lados', nota: 'Batiente izq. módulo superior campana (vuelo inferior 10mm)', type: 'door-left', pivotX: 17 },
  { id: 'S10B', mod: 'Superior', refCode: 'REF-S07', groupName: 'Puerta Superior Campana (355x420)', name: 'Puerta Sup. Campana Derecha', w: 355, h: 420, d: 15, x: 539.5, y: 1915, z: 327.5, exp: [60, 0, 320], col: 0x0ea5e9, canto: '4 lados', nota: 'Batiente der. módulo superior campana (vuelo inferior 10mm)', type: 'door-right', pivotX: 718 },
  { id: 'S12', mod: 'Superior', refCode: 'REF-S08', groupName: 'Divisor Vertical Superior', name: 'Divisor Campana / Alacena', w: 15, h: 620, d: 320, x: 727.5, y: 1810, z: 160, exp: [-60, 0, 0], col: 0x64748b, canto: 'Frontal', nota: 'Costado divisorio vertical; cajeado superior trasero de 100x15mm para tira corrida' },
  { id: 'S13', mod: 'Superior', refCode: 'REF-S12', groupName: 'Divisor Vertical Superior', name: 'Divisor Alacena / Platero', w: 15, h: 605, d: 320, x: 1452.5, y: 1817.5, z: 160, exp: [60, 0, 0], col: 0x64748b, canto: 'Frontal', nota: 'Costado divisorio (605mm) sobre base; cajeado superior trasero de 100x15mm para tira corrida' },
  { id: 'S14', mod: 'Superior', refCode: 'REF-S13', groupName: 'Base Corrida Alacena y Platero', name: 'Base Corrida Inferior Enteriza', w: 1490, h: 15, d: 320, x: 1480, y: 1507.5, z: 160, exp: [0, -160, 0], col: 0x475569, canto: 'Frontal', nota: 'Piso continuo enterizo de 1490x320mm para Alacena y Platero (X: 735..2225)' },
  { id: 'S15', mod: 'Superior', refCode: 'REF-S14', groupName: 'Repisa Intermedia Alacena', name: 'Repisa Intermedia Alacena', w: 708, h: 15, d: 300, x: 1090, y: 1817.5, z: 150, exp: [0, 0, 190], col: 0x94a3b8, canto: 'Frontal', nota: 'Entrepaño regulable con pitones (vano 710mm)' },
  { id: 'S16A', mod: 'Superior', refCode: 'REF-S15', groupName: 'Puerta Alacena Superior', name: 'Puerta Alacena Izquierda', w: 361, h: 665, d: 15, x: 908, y: 1807.5, z: 327.5, exp: [-70, 0, 330], col: 0x38bdf8, canto: '4 lados', nota: 'Batiente izquierda (vuelo inferior 25mm)', type: 'door-left', pivotX: 733 },
  { id: 'S16B', mod: 'Superior', refCode: 'REF-S15', groupName: 'Puerta Alacena Superior', name: 'Puerta Alacena Derecha', w: 361, h: 665, d: 15, x: 1272, y: 1807.5, z: 327.5, exp: [70, 0, 330], col: 0x38bdf8, canto: '4 lados', nota: 'Batiente derecha (vuelo inferior 25mm)', type: 'door-right', pivotX: 1447 },
  { id: 'S17', mod: 'Superior', refCode: 'REF-S02', groupName: 'Costado Exterior Superior', name: 'Lateral Ext. Derecho Visto', w: 15, h: 620, d: 320, x: 2232.5, y: 1810, z: 160, exp: [260, 0, 0], col: 0x64748b, canto: '4 lados', nota: 'Costado final visto derecho (Minifix a techo y base)' },
  { id: 'S21', mod: 'Superior', refCode: 'REF-S16', groupName: 'Repisa Intermedia Platero', name: 'Repisa Intermedia Platero', w: 763, h: 15, d: 300, x: 1842.5, y: 1817.5, z: 150, exp: [0, 0, 190], col: 0x94a3b8, canto: 'Frontal', nota: 'Entrepaño interior para vajilla/vasos en módulo sobre lavaplatos (vano 765mm)' },
  { id: 'S19A', mod: 'Superior', refCode: 'REF-S17', groupName: 'Puerta Platero Superior', name: 'Puerta Platero Izquierda', w: 385, h: 665, d: 15, x: 1652.5, y: 1807.5, z: 327.5, exp: [-60, 0, 330], col: 0x0ea5e9, canto: '4 lados', nota: 'Batiente izquierda (vuelo inferior 15mm)', type: 'door-left', pivotX: 1460 },
  { id: 'S19B', mod: 'Superior', refCode: 'REF-S17', groupName: 'Puerta Platero Superior', name: 'Puerta Platero Derecha', w: 385, h: 665, d: 15, x: 2040, y: 1807.5, z: 327.5, exp: [60, 0, 330], col: 0x0ea5e9, canto: '4 lados', nota: 'Batiente derecha (vuelo inferior 15mm)', type: 'door-right', pivotX: 2232 },
  { id: 'S20', mod: 'Superior', refCode: 'REF-S18', groupName: 'Tira Amarre Superior Corrida', name: 'Tira Amarre a Muro Corrida (2210x100)', w: 2210, h: 100, d: 15, x: 1120, y: 2070, z: 7.5, exp: [0, 0, -220], col: 0xef4444, canto: 'Sin canto', nota: 'Listón corrido estructural 2210x100x15mm bajo cubierta; pasa por bocaos en divisores para chazar a pared' },

  // ==========================================
  // MUEBLE INFERIOR CONCILIADO MATEMÁTICAMENTE (2100 x 700 x 600 mm)
  // Vano exacto: 2100 largo x 700 alto. Zócalo 60mm. Retranqueo 25mm.
  // ==========================================

  // --- 1. BASTIDOR DE MURO Y REFUERZO DE PISO ---
  // Todos los verticales (I15, I16, I01, I02) comparten la misma altura exacta de 700 mm sobre el poyo
  { id: 'I15', mod: 'Inferior', refCode: 'REF-I01', groupName: 'Marco Lateral Muro Concreto', name: 'Marco Lateral Izq. (Concreto)', w: 15, h: 700, d: 80, x: 7.5, y: 450, z: 520, exp: [-160, 0, 0], col: 0xf59e0b, canto: '2 Largos', nota: 'Fijado a muro izq. (X: 0..15); cantos frontal y trasero vistos (700mm); extremos tocan losa y poyo' },
  { id: 'I16', mod: 'Inferior', refCode: 'REF-I01', groupName: 'Marco Lateral Muro Concreto', name: 'Marco Lateral Der. (Concreto)', w: 15, h: 700, d: 80, x: 2092.5, y: 450, z: 520, exp: [160, 0, 0], col: 0xf59e0b, canto: '2 Largos', nota: 'Fijado a muro der. (X: 2085..2100); cantos frontal y trasero vistos (700mm); extremos tocan losa y poyo' },

  // Zocalito frontal bajo de cajonera (30 mm de alto): tope de cierre y barrera higiénica contra plagas/polvo

  // --- 2. SISTEMA GOLA SUPERIOR EN "L" (2100 MM) ---
  { id: 'I08A', mod: 'Inferior', refCode: 'REF-I03', groupName: 'Gola L: Respaldo Vertical Fondo', name: 'Gola L: Respaldo Vertical de Fondo', w: 2100, h: 70, d: 15, x: 1050, y: 765, z: 512.5, exp: [0, 40, 210], col: 0x92400e, canto: 'Frontal', nota: 'Tira vertical 2100x70x15mm adosada al cajeado; sella el fondo hasta la losa' },
  { id: 'I08B', mod: 'Inferior', refCode: 'REF-I04', groupName: 'Gola L: Piso Batea / Tope Puerta', name: 'Gola L: Piso de Batea y Tope de Puerta', w: 2100, h: 15, d: 45, x: 1050, y: 737.5, z: 542.5, exp: [0, -35, 270], col: 0xb45309, canto: 'Frontal', nota: 'Tira horizontal 2100x45x15mm; forma piso de canal y TOPE DE CIERRE para puertas' },

  // --- 3. CAJONERA CENTRAL AUTOPORTANTE (700 MM ALTO EXACTO, X: 700..1400) ---
  { id: 'I01', mod: 'Inferior', refCode: 'REF-I05', groupName: 'Costado Cajonero Cajeado Gola', name: 'Costado Cajonero Izq. (Cajeado)', w: 15, h: 700, d: 540, x: 707.5, y: 450, z: 290, exp: [-130, 0, 0], col: 0x64748b, canto: 'Frontal', nota: 'Costado 700x540mm apoya directo en poyo (Y: 100..800); cajeado Gola L y C' },
  { id: 'I02', mod: 'Inferior', refCode: 'REF-I05', groupName: 'Costado Cajonero Cajeado Gola', name: 'Costado Cajonero Der. (Cajeado)', w: 15, h: 700, d: 540, x: 1392.5, y: 450, z: 290, exp: [130, 0, 0], col: 0x64748b, canto: 'Frontal', nota: 'Costado 700x540mm apoya directo en poyo (Y: 100..800); cajeado Gola L y C' },

  { id: 'I03A1', mod: 'Inferior', refCode: 'REF-I06', groupName: 'Amarre Cajonero (670x90)', name: 'Amarre Inf. Frontal Cajonera', w: 670, h: 15, d: 90, x: 1050, y: 107.5, z: 495, exp: [0, -70, 50], col: 0x334155, canto: 'Frontal', nota: 'Tira acostada de 670x90mm sobre el poyo frontal (X: 715..1385)' },
  { id: 'I03A2', mod: 'Inferior', refCode: 'REF-I06', groupName: 'Amarre Cajonero (670x90)', name: 'Amarre Inf. Trasero Cajonera', w: 670, h: 15, d: 90, x: 1050, y: 107.5, z: 85, exp: [0, -70, -50], col: 0x334155, canto: 'Frontal', nota: 'Tira acostada de 670x90mm sobre el poyo trasera (X: 715..1385)' },
  { id: 'I03B1', mod: 'Inferior', refCode: 'REF-I06', groupName: 'Amarre Cajonero (670x90)', name: 'Amarre Sup. Frontal Cajonera', w: 670, h: 15, d: 90, x: 1050, y: 722.5, z: 495, exp: [0, 70, 50], col: 0x334155, canto: 'Frontal', nota: 'Tira superior frontal bajo piso de Gola L' },

  // --- 4. GOLA INTERMEDIO EN "C" ENTRE GAVETAS (700 MM, X: 700..1400) ---
  { id: 'I09A', mod: 'Inferior', refCode: 'REF-I07', groupName: 'Labio Horizontal Gola C', name: 'Gola C: Labio Horizontal Sup.', w: 700, h: 15, d: 45, x: 1050, y: 461.5, z: 537.5, exp: [0, 45, 280], col: 0x92400e, canto: 'Frontal', nota: 'Tira 700x45x15mm; agarre inferior gaveta alta' },
  { id: 'I09B', mod: 'Inferior', refCode: 'REF-I08', groupName: 'Gola C: Respaldo Vertical Fondo', name: 'Gola C: Respaldo Vertical Fondo', w: 700, h: 50, d: 15, x: 1050, y: 429, z: 510, exp: [0, 0, 240], col: 0x78350f, canto: 'Sin canto', nota: 'Alma vertical 700x50x15mm de la C intermedia' },
  { id: 'I09C', mod: 'Inferior', refCode: 'REF-I07', groupName: 'Labio Horizontal Gola C', name: 'Gola C: Labio Horizontal Inf.', w: 700, h: 15, d: 45, x: 1050, y: 396.5, z: 537.5, exp: [0, -45, 280], col: 0x92400e, canto: 'Frontal', nota: 'Tira 700x45x15mm; agarre superior gaveta baja' },

  // --- 5. GAVETAS CENTRALES FÍSICAS COMPLETAS (6 PIEZAS POR CAJÓN) ---
  // CAJÓN SUPERIOR (CACEROLERA ALTA REBAJADA A 110 MM PARA CABIDA DE CUBERTERO):
  { id: 'I04', mod: 'Inferior', refCode: 'REF-I09', groupName: 'Frente Gaveta Gola (694x311)', name: 'Frente Gaveta Superior Gola', w: 694, h: 311, d: 15, x: 1050, y: 609.5, z: 567.5, exp: [0, 0, 520], col: 0x0284c7, canto: '4 lados', nota: 'Frontal exterior visto 694x311mm (Y: 454..765); enrasa con puertas a Y:665 y cubre labio sup. Gola C', type: 'drawer', drawerGroupId: 'cajon-sup', slideZ: 380 },
  { id: 'I05L1', mod: 'Inferior', refCode: 'REF-I10A', groupName: 'Lateral Cajón Alto (500x110)', name: 'Lateral Izq. Cajón Sup.', w: 15, h: 110, d: 500, x: 736.5, y: 565, z: 285, exp: [-70, 0, 440], col: 0xe2e8f0, canto: 'Superior', nota: 'Costado izquierdo 500x110mm rebajado para alojar cajón cubertero superior', type: 'drawer', drawerGroupId: 'cajon-sup', slideZ: 380 },
  { id: 'I05L2', mod: 'Inferior', refCode: 'REF-I10A', groupName: 'Lateral Cajón Alto (500x110)', name: 'Lateral Der. Cajón Sup.', w: 15, h: 110, d: 500, x: 1363.5, y: 565, z: 285, exp: [70, 0, 440], col: 0xe2e8f0, canto: 'Superior', nota: 'Costado derecho 500x110mm rebajado para alojar cajón cubertero superior', type: 'drawer', drawerGroupId: 'cajon-sup', slideZ: 380 },
  { id: 'I05T1', mod: 'Inferior', refCode: 'REF-I11A', groupName: 'Testero Cajón Alto (612x110)', name: 'Contrafrente Interior Cajón Sup.', w: 612, h: 110, d: 15, x: 1050, y: 565, z: 527.5, exp: [0, 0, 480], col: 0xe2e8f0, canto: 'Superior', nota: 'Frente interior de cajón 612x110mm atornillado al frente visto', type: 'drawer', drawerGroupId: 'cajon-sup', slideZ: 380 },
  { id: 'I05T2', mod: 'Inferior', refCode: 'REF-I11A', groupName: 'Testero Cajón Alto (612x110)', name: 'Trasera Interior Cajón Sup.', w: 612, h: 110, d: 15, x: 1050, y: 565, z: 42.5, exp: [0, 0, 400], col: 0xe2e8f0, canto: 'Superior', nota: 'Trasera de cajón 612x110mm montada entre laterales', type: 'drawer', drawerGroupId: 'cajon-sup', slideZ: 380 },
  { id: 'I05F', mod: 'Inferior', refCode: 'REF-I12', groupName: 'Fondo Cajón Reforzado (642x500)', name: 'Fondo Cajón Superior (15mm)', w: 642, h: 15, d: 500, x: 1050, y: 502.5, z: 285, exp: [0, -35, 440], col: 0xcfd8dc, canto: 'Sin canto', nota: 'Fondo estructural de melamina 15mm (642x500mm); alta resistencia', type: 'drawer', drawerGroupId: 'cajon-sup', slideZ: 380 },

  // CAJÓN INFERIOR (CACEROLERA BAJA ESTÁNDAR 180 MM):
  { id: 'I06', mod: 'Inferior', refCode: 'REF-I09', groupName: 'Frente Gaveta Gola (694x311)', name: 'Frente Gaveta Inferior Gola', w: 694, h: 311, d: 15, x: 1050, y: 263.5, z: 567.5, exp: [0, 0, 600], col: 0x0369a1, canto: '4 lados', nota: 'Frontal exterior visto 694x311mm (Y: 108..419); solapa 15mm sobre labio Gola C como jalador y 7mm en base', type: 'drawer', drawerGroupId: 'cajon-inf', slideZ: 380 },
  { id: 'I07L1', mod: 'Inferior', refCode: 'REF-I10B', groupName: 'Lateral Cajón Bajo (500x180)', name: 'Lateral Izq. Cajón Inf.', w: 15, h: 180, d: 500, x: 736.5, y: 250, z: 285, exp: [-70, 0, 520], col: 0xe2e8f0, canto: 'Superior', nota: 'Costado izquierdo de 500x180mm para riel telescópico de 500mm', type: 'drawer', drawerGroupId: 'cajon-inf', slideZ: 380 },
  { id: 'I07L2', mod: 'Inferior', refCode: 'REF-I10B', groupName: 'Lateral Cajón Bajo (500x180)', name: 'Lateral Der. Cajón Inf.', w: 15, h: 180, d: 500, x: 1363.5, y: 250, z: 285, exp: [70, 0, 520], col: 0xe2e8f0, canto: 'Superior', nota: 'Costado derecho de 500x180mm para riel telescópico de 500mm', type: 'drawer', drawerGroupId: 'cajon-inf', slideZ: 380 },
  { id: 'I07T1', mod: 'Inferior', refCode: 'REF-I11B', groupName: 'Testero Cajón Bajo (612x180)', name: 'Contrafrente Interior Cajón Inf.', w: 612, h: 180, d: 15, x: 1050, y: 250, z: 527.5, exp: [0, 0, 560], col: 0xe2e8f0, canto: 'Superior', nota: 'Frente interior de cajón 612x180mm atornillado al frente visto', type: 'drawer', drawerGroupId: 'cajon-inf', slideZ: 380 },
  { id: 'I07T2', mod: 'Inferior', refCode: 'REF-I11B', groupName: 'Testero Cajón Bajo (612x180)', name: 'Trasera Interior Cajón Inf.', w: 612, h: 180, d: 15, x: 1050, y: 250, z: 42.5, exp: [0, 0, 480], col: 0xe2e8f0, canto: 'Superior', nota: 'Trasera de cajón 612x180mm montada entre laterales', type: 'drawer', drawerGroupId: 'cajon-inf', slideZ: 380 },
  { id: 'I07F', mod: 'Inferior', refCode: 'REF-I12', groupName: 'Fondo Cajón Reforzado (642x500)', name: 'Fondo Cajón Inferior (15mm)', w: 642, h: 15, d: 500, x: 1050, y: 152.5, z: 285, exp: [0, -35, 520], col: 0xcfd8dc, canto: 'Sin canto', nota: 'Fondo estructural de melamina 15mm (642x500mm); alta resistencia', type: 'drawer', drawerGroupId: 'cajon-inf', slideZ: 380 },

  // --- 6. ZONA ESTUFA (VANO ÚTIL 685 MM, X: 15..700) ---
  // Puertas de 650 mm de alto (Y: 15..665 mm): dejan 15 mm de luz sanitaria al piso cerámico y 35 mm para el canal Gola L
  { id: 'I10A', mod: 'Inferior', refCode: 'REF-I13', groupName: 'Puerta Inferior Batiente (657x340)', name: 'Puerta Estufa Izquierda', w: 340, h: 657, d: 15, x: 187, y: 436.5, z: 567.5, exp: [-130, 0, 330], col: 0x38bdf8, canto: '4 lados', nota: 'Puerta batiente 340x657mm; abre afuera izq; luz base 8mm (Y: 108..765)', type: 'door-left', pivotX: 17 },
  { id: 'I10B', mod: 'Inferior', refCode: 'REF-I13', groupName: 'Puerta Inferior Batiente (657x340)', name: 'Puerta Estufa Derecha', w: 340, h: 657, d: 15, x: 528, y: 436.5, z: 567.5, exp: [-70, 0, 330], col: 0x38bdf8, canto: '4 lados', nota: 'Puerta batiente 340x657mm; abre afuera der; luz base 8mm (Y: 108..765)', type: 'door-right', pivotX: 698 },

  // Repisa encajonada en profundidad: arranca de la pared trasera (Z=20) hasta el borde interior de I15 (Z=480), sin solaparse al frente
  { id: 'I11', mod: 'Inferior', refCode: 'REF-I14', groupName: 'Repisa Bajo Estufa (Entrepaño)', name: 'Repisa Bajo Estufa (Entrepaño)', w: 680, h: 15, d: 460, x: 357.5, y: 440, z: 250, exp: [0, 0, 190], col: 0x94a3b8, canto: 'Frontal', nota: 'Entrepaño interior 680x460mm encajonado de Z:20 a Z:480 (tope con marco I15)' },
  // Tira izquierda adosada directamente al muro de concreto (X: 0..15) por detrás de I15 (Z: 20..480)
  { id: 'I12A', mod: 'Inferior', refCode: 'REF-I15', groupName: 'Tira Soporte Repisa Estufa', name: 'Tira Soporte Repisa Izq. (Pared)', w: 15, h: 45, d: 460, x: 7.5, y: 410, z: 250, exp: [-90, 0, 0], col: 0xf59e0b, canto: 'Frontal', nota: 'Listón 460x45mm fijado a pared de concreto (X: 0..15) tras marco I15 (Z: 20..480)' },
  // Tira derecha adosada a la cara exterior de I01 (X: 685..700) con la misma profundidad (Z: 20..480)
  { id: 'I12B', mod: 'Inferior', refCode: 'REF-I15', groupName: 'Tira Soporte Repisa Estufa', name: 'Tira Soporte Repisa Der. (Cajonera)', w: 15, h: 45, d: 460, x: 692.5, y: 410, z: 250, exp: [90, 0, 0], col: 0xf59e0b, canto: 'Frontal', nota: 'Listón 460x45mm atornillado a costado exterior de cajonera I01 (Z: 20..480)' },

  // --- 7. ZONA POCETA / LAVAPLATOS (VANO ÚTIL 685 MM, X: 1400..2085) ---
  // Puertas de 650 mm de alto: simétricas con las de estufa, dejan despejado el piso para tuberías y aseo
  { id: 'I13A', mod: 'Inferior', refCode: 'REF-I13', groupName: 'Puerta Inferior Batiente (657x340)', name: 'Puerta Poceta Izquierda', w: 340, h: 657, d: 15, x: 1572, y: 436.5, z: 567.5, exp: [70, 0, 330], col: 0x38bdf8, canto: '4 lados', nota: 'Puerta batiente 340x657mm; abre afuera izq; luz base 8mm (Y: 108..765)', type: 'door-left', pivotX: 1402 },
  { id: 'I13B', mod: 'Inferior', refCode: 'REF-I13', groupName: 'Puerta Inferior Batiente (657x340)', name: 'Puerta Poceta Derecha', w: 340, h: 657, d: 15, x: 1913, y: 436.5, z: 567.5, exp: [130, 0, 330], col: 0x38bdf8, canto: '4 lados', nota: 'Puerta batiente 340x657mm; abre afuera der; luz base 8mm (Y: 108..765)', type: 'door-right', pivotX: 2083 },

  // --- 8. AMARRE TRASERO CAJONERA A MURO ---
  // Refuerzo trasero vertical enrasado en trasera de costados para anclar la cajonera a pared de concreto con chazos
  { id: 'I14C', mod: 'Inferior', refCode: 'REF-I16', groupName: 'Amarre Trasero Cajonera (670x100)', name: 'Amarre Muro Cajonera Sup.', w: 670, h: 100, d: 15, x: 1050, y: 680, z: 27.5, exp: [0, 0, -200], col: 0xef4444, canto: 'Sin canto', nota: 'Listón superior 670x100mm enrasado en trasera de costados para fijación estructural con chazos a pared' },

  // --- 9. CAJÓN INGLÉS INTERIOR CUBERTERO (OPCIONAL / ADICIONAL) ---
  // Módulo independiente dentro de la cacerolera superior (Y: 630..715 mm).
  // Se lista al final del despiece y exportaciones con etiqueta [OPCIONAL] para fácil exclusión presupuestaria.
  { id: 'I17L1', mod: 'Inferior', refCode: 'REF-OP01', groupName: '[OPCIONAL] Lateral Cajón Inglés (500x70)', name: 'Lateral Izq. Cajón Inglés Cubertero', w: 15, h: 70, d: 500, x: 736.5, y: 680, z: 285, exp: [-70, 50, 440], col: 0xfbbf24, canto: 'Superior', nota: '[OPCIONAL] Costado 500x70mm para cajón cubertero interior con riel de 500mm', type: 'drawer', drawerGroupId: 'cajon-ingles', slideZ: 380, isOptional: true },
  { id: 'I17L2', mod: 'Inferior', refCode: 'REF-OP01', groupName: '[OPCIONAL] Lateral Cajón Inglés (500x70)', name: 'Lateral Der. Cajón Inglés Cubertero', w: 15, h: 70, d: 500, x: 1363.5, y: 680, z: 285, exp: [70, 50, 440], col: 0xfbbf24, canto: 'Superior', nota: '[OPCIONAL] Costado 500x70mm para cajón cubertero interior con riel de 500mm', type: 'drawer', drawerGroupId: 'cajon-ingles', slideZ: 380, isOptional: true },
  { id: 'I17T1', mod: 'Inferior', refCode: 'REF-OP02', groupName: '[OPCIONAL] Frente Cajón Inglés Rebajado (612x50)', name: 'Frente Interior Rebajado Cubertero', w: 612, h: 50, d: 15, x: 1050, y: 670, z: 527.5, exp: [0, 50, 480], col: 0xfbbf24, canto: 'Superior', nota: '[OPCIONAL] Frente interior rebajado 50mm para uñero / agarre de mano', type: 'drawer', drawerGroupId: 'cajon-ingles', slideZ: 380, isOptional: true },
  { id: 'I17T2', mod: 'Inferior', refCode: 'REF-OP03', groupName: '[OPCIONAL] Trasera Cajón Inglés (612x70)', name: 'Trasera Interior Cajón Cubertero', w: 612, h: 70, d: 15, x: 1050, y: 680, z: 42.5, exp: [0, 50, 400], col: 0xfbbf24, canto: 'Superior', nota: '[OPCIONAL] Trasera de cajón cubertero 612x70mm montada entre laterales', type: 'drawer', drawerGroupId: 'cajon-ingles', slideZ: 380, isOptional: true },
  { id: 'I17F', mod: 'Inferior', refCode: 'REF-OP04', groupName: '[OPCIONAL] Fondo Cajón Inglés (642x500)', name: 'Fondo Cajón Cubertero (15mm)', w: 642, h: 15, d: 500, x: 1050, y: 637.5, z: 285, exp: [0, 15, 440], col: 0xfde047, canto: 'Sin canto', nota: '[OPCIONAL] Fondo melamina 15mm (642x500mm) para cubertero plástico de 612x470mm', type: 'drawer', drawerGroupId: 'cajon-ingles', slideZ: 380, isOptional: true }
];


// =========================================================================
// GENERADORES PROCEDURALES DE TEXTURAS FOTORREALISTAS (MÁRMOL Y ACERO)
// =========================================================================
function createWhiteMarbleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Fondo blanco cálido con sutil gradiente
  const baseGrad = ctx.createLinearGradient(0, 0, 1024, 1024);
  baseGrad.addColorStop(0, '#ffffff');
  baseGrad.addColorStop(0.3, '#f8fafc');
  baseGrad.addColorStop(0.7, '#f1f5f9');
  baseGrad.addColorStop(1, '#ffffff');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Nubes minerales de fondo translúcidas
  for (let i = 0; i < 35; i++) {
    const cx = (i * 137.5) % 1024;
    const cy = (i * 219.3) % 1024;
    const rad = 60 + (i % 5) * 40;
    const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, rad);
    g.addColorStop(0, 'rgba(226, 232, 240, 0.45)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawMarbleVein(points, width, color, alpha) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      const xc = (points[i - 1][0] + points[i][0]) / 2;
      const yc = (points[i - 1][1] + points[i][1]) / 2;
      ctx.quadraticCurveTo(points[i - 1][0], points[i - 1][1], xc, yc);
    }
    ctx.stroke();
  }

  // Franjas y vetas negras marmolizadas principales
  const mainBlackVeins = [
    [[20, 80], [180, 210], [380, 240], [590, 420], [820, 490], [1020, 530]],
    [[140, 30], [290, 260], [470, 480], [710, 680], [920, 880], [1024, 940]],
    [[0, 620], [210, 580], [420, 710], [670, 790], [890, 860], [1024, 980]],
    [[310, 0], [450, 160], [590, 290], [790, 370], [980, 410]],
    [[0, 290], [170, 390], [350, 360], [510, 460], [690, 450], [840, 560]]
  ];

  mainBlackVeins.forEach(v => {
    drawMarbleVein(v, 20, '#64748b', 0.18); // Halo difuminado
    drawMarbleVein(v, 8, '#334155', 0.45);  // Veta intermedia
    drawMarbleVein(v, 3, '#0f172a', 0.88);  // Núcleo negro intenso
  });

  // Ramificaciones secundarias
  const secondaryVeins = [
    [[290, 260], [370, 340], [440, 380]],
    [[470, 480], [420, 560], [370, 650]],
    [[590, 420], [670, 360], [760, 330]],
    [[420, 710], [510, 780], [550, 910]],
    [[670, 790], [760, 850], [810, 990]],
    [[170, 390], [230, 470], [280, 540]]
  ];

  secondaryVeins.forEach(v => {
    drawMarbleVein(v, 5, '#475569', 0.35);
    drawMarbleVein(v, 1.8, '#1e293b', 0.75);
  });

  ctx.globalAlpha = 1.0;
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.5, 1.5);
  return texture;
}

function createGreyMarbleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Base gris oscuro cálido definido (tono cemento oscuro / grafito mate)
  const grad = ctx.createLinearGradient(0, 0, 1024, 1024);
  grad.addColorStop(0, '#475569'); // Gris oscuro
  grad.addColorStop(0.35, '#334155');
  grad.addColorStop(0.7, '#3b4758');
  grad.addColorStop(1, '#475569');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Moteado mineral suave
  for (let i = 0; i < 40; i++) {
    const rx = (i * 157.3) % 1024;
    const ry = (i * 243.7) % 1024;
    const rrad = 40 + (i % 6) * 35;
    const radGrad = ctx.createRadialGradient(rx, ry, 5, rx, ry, rrad);
    radGrad.addColorStop(0, 'rgba(255, 255, 255, 0.07)');
    radGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = radGrad;
    ctx.beginPath();
    ctx.arc(rx, ry, rrad, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWhiteVein(points, width, alpha) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      const xc = (points[i - 1][0] + points[i][0]) / 2;
      const yc = (points[i - 1][1] + points[i][1]) / 2;
      ctx.quadraticCurveTo(points[i - 1][0], points[i - 1][1], xc, yc);
    }
    ctx.stroke();
  }

  // Líneas estilo mármol blancas fluidas (mismo patrón marmolizado)
  const whiteVeins = [
    [[15, 60], [190, 220], [390, 260], [640, 450], [890, 530], [1020, 580]],
    [[100, 380], [290, 460], [510, 590], [770, 750], [970, 810]],
    [[0, 690], [220, 730], [450, 820], [690, 880], [930, 950]],
    [[310, 0], [430, 160], [610, 290], [810, 370], [1024, 400]],
    [[130, 80], [350, 300], [470, 480], [660, 660], [820, 890]]
  ];

  whiteVeins.forEach(v => {
    drawWhiteVein(v, 12, 0.3);  // Halo blanco suave
    drawWhiteVein(v, 5, 0.7);   // Veta blanca marcada
    drawWhiteVein(v, 2, 1.0);   // Núcleo blanco nítido
  });

  const subWhiteVeins = [
    [[190, 220], [270, 300], [320, 420]],
    [[390, 260], [490, 230], [580, 200]],
    [[510, 590], [590, 660], [640, 780]],
    [[770, 750], [840, 810], [900, 920]]
  ];

  subWhiteVeins.forEach(v => {
    drawWhiteVein(v, 3.5, 0.5);
    drawWhiteVein(v, 1.5, 0.95);
  });

  // Junta sutil entre baldosas de 30cm (a la mitad: Y=512)
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 512);
  ctx.lineTo(1024, 512);
  ctx.stroke();

  ctx.globalAlpha = 1.0;
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1);
  return texture;
}

// Clasificador de frentes vistos (puertas, frentes de gaveta y condimentero)
const isPieceFront = (p) => {
  if (!p) return false;
  const frontRefs = ['REF-I09', 'REF-I13', 'REF-S07', 'REF-S11', 'REF-S15', 'REF-S17'];
  if (p.refCode && frontRefs.includes(p.refCode)) return true;
  if (p.id && (
    p.id.startsWith('I04') || p.id.startsWith('I06') ||
    p.id.startsWith('I10') || p.id.startsWith('I13') ||
    p.id.startsWith('S05A') || p.id.startsWith('S10') ||
    p.id.startsWith('S16') || p.id.startsWith('S19')
  )) return true;
  return false;
};

// Generador procedural de texturas realistas de melamina en alta resolución (1024px) con mapa de relieve (bumpMap)
function createRealisticMelamineTexture(type) {
  if (typeof document === 'undefined') return { colorMap: null, bumpMap: null };

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 1024;
  bumpCanvas.height = 1024;
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 1024, 1024);

  if (type === 'pelikano-rovere') {
    // ----------------------------------------------------
    // PELÍKANO ROVERE (Roble Miel Sincronizado)
    // Tono cálido con ondas de catedrales y veta longitudinal
    // ----------------------------------------------------
    ctx.fillStyle = '#a6703c';
    ctx.fillRect(0, 0, 1024, 1024);

    const cathedralX = [280, 720];
    cathedralX.forEach((cx) => {
      for (let r = 40; r < 500; r += 24) {
        ctx.beginPath();
        bCtx.beginPath();
        ctx.strokeStyle = r % 48 === 0 ? '#7e4b20' : '#8f5b2b';
        bCtx.strokeStyle = r % 48 === 0 ? '#383838' : '#b8b8b8';
        ctx.lineWidth = 2.4 + Math.sin(r) * 1.5;
        bCtx.lineWidth = 2.0;
        ctx.globalAlpha = 0.18;
        bCtx.globalAlpha = 0.28;

        ctx.moveTo(cx - r * 1.2, 0);
        ctx.bezierCurveTo(cx - r * 0.8, 300 + r, cx + r * 0.8, 300 + r, cx + r * 1.2, 0);
        ctx.stroke();

        bCtx.moveTo(cx - r * 1.2, 0);
        bCtx.bezierCurveTo(cx - r * 0.8, 300 + r, cx + r * 0.8, 300 + r, cx + r * 1.2, 0);
        bCtx.stroke();
      }
    });

    // Vetado vertical continuo (rayas de fibra de madera)
    ctx.globalAlpha = 0.12;
    bCtx.globalAlpha = 0.35;
    for (let i = 0; i < 600; i++) {
      const x = Math.random() * 1024;
      ctx.fillStyle = Math.random() > 0.5 ? '#643916' : '#c28b55';
      bCtx.fillStyle = Math.random() > 0.5 ? '#202020' : '#d0d0d0';
      const w = 1.0 + Math.random() * 2.5;
      const h = 40 + Math.random() * 260;
      const y = Math.random() * 1024;
      ctx.fillRect(x, y, w, h);
      bCtx.fillRect(x, y, w, h);
    }

    // Poros profundos sincrónicos
    ctx.globalAlpha = 0.22;
    bCtx.globalAlpha = 0.50;
    ctx.fillStyle = '#4a280f';
    bCtx.fillStyle = '#101010';
    for (let p = 0; p < 800; p++) {
      const px = Math.random() * 1024;
      const py = Math.random() * 1024;
      ctx.fillRect(px, py, 1.2, 8 + Math.random() * 22);
      bCtx.fillRect(px, py, 1.2, 8 + Math.random() * 22);
    }
  } else if (type === 'pelikano-macadamia') {
    // ----------------------------------------------------
    // PELÍKANO MACADAMIA (Nogal Cálido Profundo)
    // Tono café/canela chocolate de alta gama
    // ----------------------------------------------------
    ctx.fillStyle = '#543828';
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.globalAlpha = 0.16;
    bCtx.globalAlpha = 0.40;
    for (let i = 0; i < 700; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      ctx.fillStyle = Math.random() > 0.4 ? '#331f14' : '#734c37';
      bCtx.fillStyle = Math.random() > 0.4 ? '#222222' : '#cccccc';
      ctx.fillRect(x, y, 1.2 + Math.random() * 2.8, 60 + Math.random() * 320);
      bCtx.fillRect(x, y, 1.2 + Math.random() * 2.8, 60 + Math.random() * 320);
    }

    ctx.globalAlpha = 0.30;
    bCtx.globalAlpha = 0.60;
    ctx.fillStyle = '#1f130b';
    bCtx.fillStyle = '#080808';
    for (let p = 0; p < 900; p++) {
      ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 1.4, 12 + Math.random() * 28);
      bCtx.fillRect(Math.random() * 1024, Math.random() * 1024, 1.4, 12 + Math.random() * 28);
    }
  } else if (type === 'pelikano-bellota') {
    // ----------------------------------------------------
    // PELÍKANO BELLOTA (Roble Escandinavo Claro)
    // Tono ceniza beige nórdico sutil
    // ----------------------------------------------------
    ctx.fillStyle = '#b59e84';
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.globalAlpha = 0.14;
    bCtx.globalAlpha = 0.30;
    for (let i = 0; i < 500; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      ctx.fillStyle = Math.random() > 0.5 ? '#877058' : '#d1bfa9';
      bCtx.fillStyle = Math.random() > 0.5 ? '#404040' : '#c0c0c0';
      ctx.fillRect(x, y, 1.5 + Math.random() * 2.5, 40 + Math.random() * 200);
      bCtx.fillRect(x, y, 1.5 + Math.random() * 2.5, 40 + Math.random() * 200);
    }
  } else if (type === 'pelikano-carbono') {
    // ----------------------------------------------------
    // PELÍKANO CARBONO (Madera Negra Sincronizada)
    // Negro con veta de madera grabada y poro táctil
    // ----------------------------------------------------
    ctx.fillStyle = '#18191d';
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.globalAlpha = 0.14;
    bCtx.globalAlpha = 0.65;
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      ctx.fillStyle = '#2c2e35';
      bCtx.fillStyle = '#e0e0e0';
      ctx.fillRect(x, y, 1.2 + Math.random() * 2.2, 50 + Math.random() * 280);
      bCtx.fillRect(x, y, 1.2 + Math.random() * 2.2, 50 + Math.random() * 280);
    }

    ctx.globalAlpha = 0.40;
    bCtx.globalAlpha = 0.70;
    ctx.fillStyle = '#0a0a0c';
    bCtx.fillStyle = '#050505';
    for (let p = 0; p < 800; p++) {
      ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 1.2, 10 + Math.random() * 30);
      bCtx.fillRect(Math.random() * 1024, Math.random() * 1024, 1.2, 10 + Math.random() * 30);
    }
  } else if (type === 'pelikano-plomo') {
    // ----------------------------------------------------
    // PELÍKANO PLOMO / GRAFITO (Súper Mate Sedoso)
    // Micro-poro aterciopelado anti-huella
    // ----------------------------------------------------
    ctx.fillStyle = '#2d3542';
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.globalAlpha = 0.025;
    bCtx.globalAlpha = 0.10;
    for (let i = 0; i < 600; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      ctx.fillStyle = Math.random() > 0.5 ? '#ffffff' : '#000000';
      bCtx.fillStyle = Math.random() > 0.5 ? '#ffffff' : '#000000';
      ctx.fillRect(x, y, 2, 2);
      bCtx.fillRect(x, y, 2, 2);
    }
  } else {
    // ----------------------------------------------------
    // PELÍKANO BLANCO GLACIAL (Satinado Nieve)
    // ----------------------------------------------------
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.globalAlpha = 0.015;
    bCtx.globalAlpha = 0.05;
    for (let i = 0; i < 500; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      ctx.fillStyle = Math.random() > 0.5 ? '#ffffff' : '#cbd5e1';
      bCtx.fillStyle = Math.random() > 0.5 ? '#ffffff' : '#000000';
      ctx.fillRect(x, y, 2, 2);
      bCtx.fillRect(x, y, 2, 2);
    }
  }

  ctx.globalAlpha = 1.0;
  bCtx.globalAlpha = 1.0;

  const colorMap = new THREE.CanvasTexture(canvas);
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(1, 1);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1, 1);

  return { colorMap, bumpMap };
}

// Catálogo interactivo de temas para la cocina (Referencias Oficiales Pelíkano / Madecentro / Homecenter)
const MELAMINE_THEMES = [
  // ================= BICOLOR / COMBINADOS =================
  {
    id: 'bicolor-carbono-blanco',
    category: 'bicolor',
    name: 'Pelíkano Carbono & Blanco',
    subtitle: 'Frentes Madera Negra Sincronizada + Casco Blanco Glacial',
    tag: '⭐ Tendencia 2026',
    front: { name: 'Pelíkano Carbono', hex: '#18191d', colorNum: 0x18191d, textureType: 'pelikano-carbono', roughness: 0.55, metalness: 0.05, bumpScale: 0.14 },
    carcass: { name: 'Blanco Glacial', hex: '#f8fafc', colorNum: 0xf8fafc, textureType: 'pelikano-blanco', roughness: 0.32, metalness: 0.02, bumpScale: 0.02 },
    defaultMaterialText: 'Pelíkano Carbono Madera Negra / Blanco Glacial 15 mm'
  },
  {
    id: 'bicolor-plomo-blanco',
    category: 'bicolor',
    name: 'Pelíkano Plomo & Blanco',
    subtitle: 'Frentes Gris Plomo Súper Mate + Casco Blanco Glacial',
    tag: 'Minimalista',
    front: { name: 'Pelíkano Plomo Mate', hex: '#2d3542', colorNum: 0x2d3542, textureType: 'pelikano-plomo', roughness: 0.42, metalness: 0.04, bumpScale: 0.03 },
    carcass: { name: 'Blanco Glacial', hex: '#f8fafc', colorNum: 0xf8fafc, textureType: 'pelikano-blanco', roughness: 0.32, metalness: 0.02, bumpScale: 0.02 },
    defaultMaterialText: 'Pelíkano Plomo Mate / Blanco Glacial 15 mm'
  },
  {
    id: 'bicolor-rovere-blanco',
    category: 'bicolor',
    name: 'Pelíkano Rovere & Blanco',
    subtitle: 'Frentes Roble Miel Sincronizado + Casco Blanco Glacial',
    tag: '#1 en Ventas Colombia',
    front: { name: 'Pelíkano Rovere', hex: '#a6703c', colorNum: 0xa6703c, textureType: 'pelikano-rovere', roughness: 0.48, metalness: 0.03, bumpScale: 0.10 },
    carcass: { name: 'Blanco Glacial', hex: '#f8fafc', colorNum: 0xf8fafc, textureType: 'pelikano-blanco', roughness: 0.32, metalness: 0.02, bumpScale: 0.02 },
    defaultMaterialText: 'Pelíkano Rovere (Frentes) / Blanco Glacial (Casco) 15 mm'
  },
  {
    id: 'bicolor-macadamia-blanco',
    category: 'bicolor',
    name: 'Pelíkano Macadamia & Blanco',
    subtitle: 'Frentes Nogal Cálido + Casco Blanco Glacial',
    tag: 'Alta Gama',
    front: { name: 'Pelíkano Macadamia', hex: '#543828', colorNum: 0x543828, textureType: 'pelikano-macadamia', roughness: 0.46, metalness: 0.03, bumpScale: 0.09 },
    carcass: { name: 'Blanco Glacial', hex: '#f8fafc', colorNum: 0xf8fafc, textureType: 'pelikano-blanco', roughness: 0.32, metalness: 0.02, bumpScale: 0.02 },
    defaultMaterialText: 'Pelíkano Macadamia / Blanco Glacial 15 mm'
  },
  {
    id: 'bicolor-bellota-blanco',
    category: 'bicolor',
    name: 'Pelíkano Bellota & Blanco',
    subtitle: 'Frentes Roble Nórdico Claro + Casco Blanco Glacial',
    tag: 'Escandinavo',
    front: { name: 'Pelíkano Bellota', hex: '#b59e84', colorNum: 0xb59e84, textureType: 'pelikano-bellota', roughness: 0.50, metalness: 0.02, bumpScale: 0.07 },
    carcass: { name: 'Blanco Glacial', hex: '#f8fafc', colorNum: 0xf8fafc, textureType: 'pelikano-blanco', roughness: 0.32, metalness: 0.02, bumpScale: 0.02 },
    defaultMaterialText: 'Pelíkano Bellota / Blanco Glacial 15 mm'
  },

  // ================= MONOCROMÁTICO / COLOR ÚNICO =================
  {
    id: 'mono-rovere',
    category: 'unicolor',
    name: 'Pelíkano Rovere Integral',
    subtitle: 'Todo el mueble en Roble Miel Sincronizado',
    tag: 'Cálido Natural',
    front: { name: 'Pelíkano Rovere', hex: '#a6703c', colorNum: 0xa6703c, textureType: 'pelikano-rovere', roughness: 0.48, metalness: 0.03, bumpScale: 0.10 },
    carcass: { name: 'Pelíkano Rovere', hex: '#a6703c', colorNum: 0xa6703c, textureType: 'pelikano-rovere', roughness: 0.48, metalness: 0.03, bumpScale: 0.10 },
    defaultMaterialText: 'Pelíkano Rovere 15 mm'
  },
  {
    id: 'mono-carbono',
    category: 'unicolor',
    name: 'Pelíkano Carbono Integral',
    subtitle: 'Todo el mueble en Madera Negra Sincronizada',
    tag: 'Vanguardia Black',
    front: { name: 'Pelíkano Carbono', hex: '#18191d', colorNum: 0x18191d, textureType: 'pelikano-carbono', roughness: 0.55, metalness: 0.05, bumpScale: 0.14 },
    carcass: { name: 'Pelíkano Carbono', hex: '#18191d', colorNum: 0x18191d, textureType: 'pelikano-carbono', roughness: 0.55, metalness: 0.05, bumpScale: 0.14 },
    defaultMaterialText: 'Pelíkano Carbono Madera Negra 15 mm'
  },
  {
    id: 'mono-blanco',
    category: 'unicolor',
    name: 'Pelíkano Blanco Glacial',
    subtitle: 'Todo el mueble en Blanco Satinado uniforme',
    tag: 'Luminoso Clásico',
    front: { name: 'Blanco Glacial', hex: '#f8fafc', colorNum: 0xf8fafc, textureType: 'pelikano-blanco', roughness: 0.32, metalness: 0.02, bumpScale: 0.02 },
    carcass: { name: 'Blanco Glacial', hex: '#f8fafc', colorNum: 0xf8fafc, textureType: 'pelikano-blanco', roughness: 0.32, metalness: 0.02, bumpScale: 0.02 },
    defaultMaterialText: 'Pelíkano Blanco Glacial 15 mm'
  },
  {
    id: 'mono-macadamia',
    category: 'unicolor',
    name: 'Pelíkano Macadamia Integral',
    subtitle: 'Todo el mueble en Nogal Canela Profundo',
    tag: 'Boutique',
    front: { name: 'Pelíkano Macadamia', hex: '#543828', colorNum: 0x543828, textureType: 'pelikano-macadamia', roughness: 0.46, metalness: 0.03, bumpScale: 0.09 },
    carcass: { name: 'Pelíkano Macadamia', hex: '#543828', colorNum: 0x543828, textureType: 'pelikano-macadamia', roughness: 0.46, metalness: 0.03, bumpScale: 0.09 },
    defaultMaterialText: 'Pelíkano Macadamia 15 mm'
  },
  {
    id: 'mono-plomo',
    category: 'unicolor',
    name: 'Pelíkano Plomo Grafito',
    subtitle: 'Todo el mueble en Gris Plomo Súper Mate',
    tag: 'Industrial Urbano',
    front: { name: 'Pelíkano Plomo Mate', hex: '#2d3542', colorNum: 0x2d3542, textureType: 'pelikano-plomo', roughness: 0.42, metalness: 0.04, bumpScale: 0.03 },
    carcass: { name: 'Pelíkano Plomo Mate', hex: '#2d3542', colorNum: 0x2d3542, textureType: 'pelikano-plomo', roughness: 0.42, metalness: 0.04, bumpScale: 0.03 },
    defaultMaterialText: 'Pelíkano Plomo Grafito Mate 15 mm'
  }
];

export default function CocinaApp() {
  const mountRef = useRef(null);

  const [explodeFactor, setExplodeFactor] = useState(0);
  const [targetExplode, setTargetExplode] = useState(0);

  const [partsList, setPartsList] = useState(PARTS_DATA);
  const [selectedPart, setSelectedPart] = useState(null);
  const [filterMod, setFilterMod] = useState('Inferior');
  const [viewMode, setViewMode] = useState('individual'); // 'individual' | 'consolidated'
  const [projectMaterial, setProjectMaterial] = useState('Pelíkano Carbono Madera Negra / Blanco Glacial 15 mm');
  const [currentThemeId, setCurrentThemeId] = useState('bicolor-carbono-blanco');
  const [themeCategory, setThemeCategory] = useState('bicolor'); // 'bicolor' | 'unicolor'
  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const texturesRef = useRef({});

  const activeTheme = useMemo(() => {
    return MELAMINE_THEMES.find((t) => t.id === currentThemeId) || MELAMINE_THEMES[0];
  }, [currentThemeId]);

  const filteredThemes = useMemo(() => {
    return MELAMINE_THEMES.filter((t) => t.category === themeCategory);
  }, [themeCategory]);

  const handleSelectTheme = (theme) => {
    setCurrentThemeId(theme.id);
    setProjectMaterial(theme.defaultMaterialText);
  };

  useEffect(() => {
    texturesRef.current = {
      'pelikano-rovere': createRealisticMelamineTexture('pelikano-rovere'),
      'pelikano-macadamia': createRealisticMelamineTexture('pelikano-macadamia'),
      'pelikano-bellota': createRealisticMelamineTexture('pelikano-bellota'),
      'pelikano-carbono': createRealisticMelamineTexture('pelikano-carbono'),
      'pelikano-plomo': createRealisticMelamineTexture('pelikano-plomo'),
      'pelikano-blanco': createRealisticMelamineTexture('pelikano-blanco')
    };
  }, []);

  const getInitialCantoState = (part, idx) => {
    if (part.canto === '4 lados') return true;
    if (part.canto === 'Frontal') return idx === 0;
    if (part.canto === 'Superior') return idx === 0;
    if (part.canto === '2 Largos') return idx === 0 || idx === 1;
    if (part.canto === '1L + 1A') return idx === 0 || idx === 2;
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

  const [isTranslucent, setIsTranslucent] = useState(false);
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

  const isTranslucentRef = useRef(isTranslucent);
  isTranslucentRef.current = isTranslucent;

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
    camera.position.set(1120, 1100, 3800);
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
    controls.target.set(1120, 1100, 300);
    controls.maxDistance = 8000;
    controls.minDistance = 300;
    controlsRef.current = controls;

    // Iluminación Profesional de Estudio Equilibrada
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e293b, 0.9);
    hemiLight.position.set(0, 2000, 0);
    scene.add(hemiLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight1.position.set(1500, 2500, 2000);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x94a3b8, 0.6);
    dirLight2.position.set(-1500, 1000, -1000);
    scene.add(dirLight2);

    // Grid Floor exactamente a nivel de piso real Y = 0
    const grid = new THREE.GridHelper(5000, 50, 0x334155, 0x1e293b);
    grid.position.y = 0;
    scene.add(grid);

    // ==========================================
    // ENTORNO DE OBRA CIVIL (ORIGEN Y = 0 PISO REAL)
    // ==========================================
    const concreteGroup = new THREE.Group();
    concreteGroupRef.current = concreteGroup;
    scene.add(concreteGroup);

    // Texturas procedurales de alta resolución (Mármoles estilo render)
    const whiteMarbleTexture = createWhiteMarbleTexture();
    const greyMarbleTexture = createGreyMarbleTexture();

    // 1. Mármol Blanco con Franja/Vetas Negras (Mesón, Muro Derecho, Pollito)
    const whiteMarbleMat = new THREE.MeshStandardMaterial({
      map: whiteMarbleTexture,
      roughness: 0.15,
      metalness: 0.04,
      transparent: false,
      opacity: 1.0
    });
    whiteMarbleMat.userData = { baseOpacity: 0.98 };

    // 2. Salpicadero: Mármol Gris Claro con Líneas Blancas
    const salpicaderoMat = new THREE.MeshStandardMaterial({
      map: greyMarbleTexture,
      roughness: 0.35,
      metalness: 0.0,
      transparent: false,
      opacity: 1.0
    });
    salpicaderoMat.userData = { baseOpacity: 0.98 };

    // Materiales de entorno
    const floorTileMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.1,
      transparent: false,
      opacity: 1.0
    });
    floorTileMat.userData = { baseOpacity: 0.9 };

    const murTrasMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.9,
      transparent: false,
      opacity: 1.0
    });
    murTrasMat.userData = { baseOpacity: 0.75 };

    const murTransMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.5,
      transparent: true,
      opacity: 0.18,
      depthWrite: false
    });
    murTransMat.userData = { baseOpacity: 0.18, isGuideWall: true };

    const estufaMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.2,
      metalness: 0.85,
      transparent: false,
      opacity: 1.0
    });
    estufaMat.userData = { baseOpacity: 0.95 };

    const campanaMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.2,
      metalness: 0.85,
      transparent: false,
      opacity: 1.0
    });
    campanaMat.userData = { baseOpacity: 0.95 };

    // A. Piso cerámico nivelado de la cocina (a Y = 0mm)
    const floorTileMesh = new THREE.Mesh(new THREE.BoxGeometry(3400, 10, 2200), floorTileMat);
    floorTileMesh.position.set(1200, -5, 900);
    concreteGroup.add(floorTileMesh);

    // B. Pollito / Poyo de mampostería en Blanco Marmolizado (Y: 0..100mm, X: 0..2100mm)
    const pollitoGeo = new THREE.BoxGeometry(2100, 100, 600);
    const pollitoMesh = new THREE.Mesh(pollitoGeo, whiteMarbleMat);
    pollitoMesh.position.set(1050, 50, 300);
    const pollitoEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(pollitoGeo),
      new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.6 })
    );
    pollitoMesh.add(pollitoEdges);
    concreteGroup.add(pollitoMesh);

    // C. Muro izquierdo maestro / mocheta de la estufa (144 cm de fondo x 221.5 cm de alto, Y: 0..2215mm)
    const murIzqGeo = new THREE.BoxGeometry(100, 2215, 1440);
    const murIzq = new THREE.Mesh(murIzqGeo, murTransMat);
    murIzq.position.set(-50, 1107.5, 720);
    const murIzqEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(murIzqGeo),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 })
    );
    murIzq.add(murIzqEdges);
    concreteGroup.add(murIzq);

    // D. Muro derecho de apoyo bajo la losa en Blanco Marmolizado (Y: 0..800mm, X: 2100..2240mm)
    const murDerGeo = new THREE.BoxGeometry(140, 800, 600);
    const murDer = new THREE.Mesh(murDerGeo, whiteMarbleMat);
    murDer.position.set(2170, 400, 300);
    const murDerEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(murDerGeo),
      new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.5 })
    );
    murDer.add(murDerEdges);
    concreteGroup.add(murDer);

    // E. Mesón / Losa de Concreto en Blanco Marmolizado (10cm espesor, Y: 800..900mm, X: 0..2240mm)
    const mesonGeo = new THREE.BoxGeometry(2240, 100, 600);
    const mesonLosa = new THREE.Mesh(mesonGeo, whiteMarbleMat);
    mesonLosa.position.set(1120, 850, 300);
    const mesonEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(mesonGeo),
      new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.4 })
    );
    mesonLosa.add(mesonEdges);
    concreteGroup.add(mesonLosa);

    // Cajeado ranura Gola L en losa (X: 0..2100 en vano de puertas, Y: 800..830mm)
    const golaCutLosa = new THREE.Mesh(
      new THREE.BoxGeometry(2100, 30, 45),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, wireframe: true })
    );
    golaCutLosa.position.set(1050, 815, 542.5);
    concreteGroup.add(golaCutLosa);

    // F. Muro Trasero Real (2.24 m de ancho x 2.215 m de alto, X: 0..2240mm enrasado exacto)
    const murTrasGeo = new THREE.BoxGeometry(2240, 2215, 20);
    const murTras = new THREE.Mesh(murTrasGeo, murTrasMat);
    murTras.position.set(1120, 1107.5, -10);
    const murTrasEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(murTrasGeo),
      new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.8 })
    );
    murTras.add(murTrasEdges);
    concreteGroup.add(murTras);

    // G. Cielo Raso de Drywall (Referencia física a Y: 2215mm, ancho exacto 2.24 m, X: 0..2240mm)
    const ceilingGeo = new THREE.BoxGeometry(2240, 15, 750);
    const drywallCeiling = new THREE.Mesh(ceilingGeo, murTransMat);
    drywallCeiling.position.set(1120, 2222.5, 300);
    const ceilingEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(ceilingGeo),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.6 })
    );
    drywallCeiling.add(ceilingEdges);
    concreteGroup.add(drywallCeiling);

    // H. Estufa a gas empotrada (600 x 510 mm, sobre mesón a Y: 900..910mm)
    const estufaMesh = new THREE.Mesh(new THREE.BoxGeometry(600, 10, 510), estufaMat);
    estufaMesh.position.set(420, 905, 300);
    concreteGroup.add(estufaMesh);

    // I. Campana extractora slim de 60cm en nicho superior (negra como la estufa, Y: 1570..1710mm)
    const campanaGeo = new THREE.BoxGeometry(595, 140, 300);
    const campanaMesh = new THREE.Mesh(campanaGeo, campanaMat);
    campanaMesh.position.set(420, 1640, 160);
    const campanaEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(campanaGeo),
      new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.8 })
    );
    campanaMesh.add(campanaEdges);
    concreteGroup.add(campanaMesh);

    // J. Salpicadero de baldosas de 60cm en Mármol Gris Claro con Líneas Blancas (Y: 900..1500mm)
    const salpicaderoTras = new THREE.Mesh(new THREE.BoxGeometry(2240, 600, 6), salpicaderoMat);
    salpicaderoTras.position.set(1120, 1200, 3);
    const salpEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2240, 600, 6)),
      new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.35 })
    );
    salpicaderoTras.add(salpEdges);
    concreteGroup.add(salpicaderoTras);

    // Salpicadero en mocheta lateral izquierda (Z: 0..600mm)
    const salpicaderoLat = new THREE.Mesh(new THREE.BoxGeometry(6, 600, 600), salpicaderoMat);
    salpicaderoLat.position.set(3, 1200, 300);
    const salpLatEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(6, 600, 600)),
      new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.35 })
    );
    salpicaderoLat.add(salpLatEdges);
    concreteGroup.add(salpicaderoLat);

    // K. Poceta / Lavaplatos en Acero Inoxidable (X: 1500..2040mm, centrada en vano de poceta)
    const inoxMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.18,
      metalness: 0.92,
      transparent: false,
      opacity: 1.0
    });
    inoxMat.userData = { baseOpacity: 0.95 };
    // Reborde superior poceta (apoya sobre mesón a Y: 900mm)
    const pocetaRim = new THREE.Mesh(new THREE.BoxGeometry(540, 6, 440), inoxMat);
    pocetaRim.position.set(1770, 903, 300);
    concreteGroup.add(pocetaRim);

    // Pozo profundo empotrado en gris oscuro original (Y: 760..900mm)
    const pocetaPozo = new THREE.Mesh(new THREE.BoxGeometry(470, 140, 370), new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.3,
      metalness: 0.85
    }));
    pocetaPozo.position.set(1770, 830, 300);
    concreteGroup.add(pocetaPozo);

    // Grifo monomando cromado
    const grifoBase = new THREE.Mesh(new THREE.CylinderGeometry(15, 18, 40, 16), inoxMat);
    grifoBase.position.set(1770, 925, 120);
    concreteGroup.add(grifoBase);
    const grifoSpout = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 120, 16), inoxMat);
    grifoSpout.rotation.x = Math.PI * 0.15;
    grifoSpout.position.set(1770, 980, 150);
    concreteGroup.add(grifoSpout);

    concreteMaterialsRef.current = [
      floorTileMat,
      murTrasMat,
      murTransMat,
      estufaMat,
      campanaMat,
      whiteMarbleMat,
      salpicaderoMat,
      inoxMat
    ];

    // Generar Mallas de Carpintería
    meshesRef.current = PARTS_DATA.map((part) => {
      const geo = new THREE.BoxGeometry(part.w, part.h, part.d);
      const isAlu = part.canto === 'Aluminio';
      const mat = new THREE.MeshStandardMaterial({
        color: isAlu ? 0xe2e8f0 : part.col,
        roughness: isAlu ? 0.15 : 0.4,
        metalness: isAlu ? 0.95 : 0.08,
        transparent: false,
        opacity: 1.0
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
        const transActive = isTranslucentRef.current;
        if (expF > 0.02) {
          const fade = Math.max(0, 1 - expF * 3.5);
          concreteMaterialsRef.current.forEach((m) => {
            const baseOp = m.userData?.isGuideWall ? 0.18 : (transActive ? (m.userData?.baseOpacity ?? 0.98) : 1.0);
            m.transparent = transActive || !!m.userData?.isGuideWall;
            m.depthWrite = true;
            m.opacity = fade * baseOp;
            m.visible = fade > 0.01;
          });
        } else {
          concreteMaterialsRef.current.forEach((m) => {
            const baseOp = m.userData?.isGuideWall ? 0.18 : (transActive ? (m.userData?.baseOpacity ?? 0.98) : 1.0);
            m.transparent = transActive || !!m.userData?.isGuideWall;
            m.depthWrite = true;
            m.opacity = isConcreteShown ? baseOp : 0;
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

  // Actualización reactiva de materiales (temas de acabado, texturas, resaltado en rojo y rayos X)
  useEffect(() => {
    if (!meshesRef.current.length) return;

    const currentTheme = MELAMINE_THEMES.find((t) => t.id === currentThemeId) || MELAMINE_THEMES[0];

    meshesRef.current.forEach(({ mesh, part }) => {
      const isSelected = selectedPart && (
        selectedPart.id === part.id ||
        (selectedPart.ids && selectedPart.ids.includes(part.id))
      );

      const isAlu = part.canto === 'Aluminio';
      const isFront = isPieceFront(part);
      const styleConfig = isFront ? currentTheme.front : currentTheme.carcass;

      if (isSelected) {
        mesh.material.color.setHex(0xff0000);
        if (mesh.material.emissive) mesh.material.emissive.setHex(0x660000);
        mesh.material.roughness = 0.4;
        mesh.material.metalness = 0.1;
        if (mesh.material.map) {
          mesh.material.map = null;
          mesh.material.needsUpdate = true;
        }
      } else if (isAlu) {
        mesh.material.color.setHex(0xe2e8f0);
        if (mesh.material.emissive) mesh.material.emissive.setHex(0x000000);
        mesh.material.roughness = 0.15;
        mesh.material.metalness = 0.95;
        if (mesh.material.map) {
          mesh.material.map = null;
          mesh.material.needsUpdate = true;
        }
      } else {
        mesh.material.color.setHex(styleConfig.colorNum);
        if (mesh.material.emissive) mesh.material.emissive.setHex(0x000000);
        mesh.material.roughness = styleConfig.roughness;
        mesh.material.metalness = styleConfig.metalness;

        const texPair = texturesRef.current ? texturesRef.current[styleConfig.textureType] : null;
        if (texPair) {
          if (mesh.material.map !== texPair.colorMap) {
            mesh.material.map = texPair.colorMap;
            mesh.material.needsUpdate = true;
          }
          if (mesh.material.bumpMap !== texPair.bumpMap) {
            mesh.material.bumpMap = texPair.bumpMap;
            mesh.material.bumpScale = styleConfig.bumpScale || 0.08;
            mesh.material.needsUpdate = true;
          }
        } else {
          if (mesh.material.map) {
            mesh.material.map = null;
            mesh.material.needsUpdate = true;
          }
          if (mesh.material.bumpMap) {
            mesh.material.bumpMap = null;
            mesh.material.needsUpdate = true;
          }
        }
      }
      // Modo Transparencia sutil (0.95) vs Modo Sólido Puro (1.0)
      if (isTranslucent) {
        mesh.material.transparent = true;
        mesh.material.opacity = isSelected ? 0.98 : 0.95;
        mesh.material.depthWrite = true;
      } else {
        mesh.material.transparent = false;
        mesh.material.opacity = 1.0;
        mesh.material.depthWrite = true;
      }
      mesh.material.needsUpdate = true;

      // Definición nítida de aristas según el tono de la pieza
      const lineObj = mesh.children.find((c) => c.isLineSegments);
      if (lineObj && lineObj.material) {
        if (isSelected) {
          lineObj.material.color.setHex(0xffffff);
        } else if (isAlu) {
          lineObj.material.color.setHex(0x0284c7);
        } else if (styleConfig.colorNum === 0x18191d || styleConfig.colorNum === 0x2d3542 || styleConfig.colorNum === 0x543828) {
          lineObj.material.color.setHex(0x64748b);
        } else {
          lineObj.material.color.setHex(0x94a3b8);
        }
      }
    });

    if (concreteMaterialsRef.current) {
      concreteMaterialsRef.current.forEach((m) => {
        if (!m.userData?.isGuideWall) {
          m.transparent = isTranslucent;
          m.opacity = isTranslucent ? (m.userData?.baseOpacity ?? 0.98) : 1.0;
          m.depthWrite = true;
          m.needsUpdate = true;
        }
      });
    }
  }, [isTranslucent, selectedPart, currentThemeId]);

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
          isGroup: true,
          isOptional: !!p.isOptional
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
      cam.position.set(1120, 4500, 300);
      ctrl.target.set(1120, 1100, 300);
    } else if (preset === 'front') {
      cam.position.set(1120, 1100, 3800);
      ctrl.target.set(1120, 1100, 300);
    } else if (preset === 'side') {
      cam.position.set(-2800, 1100, 300);
      ctrl.target.set(1120, 1100, 300);
    } else if (preset === 'iso') {
      cam.position.set(2800, 2200, 2800);
      ctrl.target.set(1120, 1100, 300);
    }
    ctrl.update();
  };

  const exportExcel = (mode = viewMode) => {
    const wb = XLSX.utils.book_new();

    if (mode === 'consolidated') {
      const data = [
        ['N', 'MATERIAL', 'DESCRIPCION', 'CANT', 'LARGO (mm)', 'ANCHO (mm)', 'L1', 'L2', 'A1', 'A2', 'REF. TALLER', 'OBSERVACIONES']
      ];

      let hasSeparatedOptionalExcel = false;
      consolidatedParts.forEach((item, idx) => {
        const c = item.cantosCustom || [0, 1, 2, 3].map((i) => getInitialCantoState(item, i));
        const isOpt = item.isOptional || (item.refCode && item.refCode.startsWith('REF-OP'));
        if (isOpt && !hasSeparatedOptionalExcel) {
          hasSeparatedOptionalExcel = true;
          data.push(['---', '---', '--- PIEZAS OPCIONALES: CAJÓN INGLÉS CUBERTERO ---', '---', '---', '---', '-', '-', '-', '-', 'OPCIONAL', 'Fabricar solo si se aprueba presupuesto']);
        }
        data.push([
          idx + 1,
          projectMaterial,
          item.name,
          item.cant,
          item.largo,
          item.ancho,
          c[0] ? 'D' : '',
          c[1] ? 'D' : '',
          c[2] ? 'D' : '',
          c[3] ? 'D' : '',
          item.refCode || `REF-${idx + 1}`,
          item.nota || ''
        ]);
      });

      const ws = XLSX.utils.aoa_to_sheet(data);
      ws['!cols'] = [
        { wch: 5 },
        { wch: 18 },
        { wch: 40 },
        { wch: 8 },
        { wch: 12 },
        { wch: 12 },
        { wch: 6 },
        { wch: 6 },
        { wch: 6 },
        { wch: 6 },
        { wch: 14 },
        { wch: 50 }
      ];

      XLSX.utils.book_append_sheet(wb, ws, 'Plantilla de Corte');
      XLSX.writeFile(wb, `Plantilla_Corte_${filterMod}_${projectMaterial.replace(/\s+/g, '_')}.xlsx`);
    } else {
      const data = [
        ['N', 'MATERIAL', 'DESCRIPCION', 'CANT', 'LARGO (mm)', 'ANCHO (mm)', 'L1', 'L2', 'A1', 'A2', 'ID_PIEZA', 'OBSERVACIONES']
      ];

      let hasSeparatedOptionalIndiv = false;
      filteredParts.forEach((p, idx) => {
        const { largo, ancho } = getPartPlateDimensions(p);
        const c = p.cantosCustom || [0, 1, 2, 3].map((i) => getInitialCantoState(p, i));
        const isOpt = p.isOptional || (p.refCode && p.refCode.startsWith('REF-OP'));
        if (isOpt && !hasSeparatedOptionalIndiv) {
          hasSeparatedOptionalIndiv = true;
          data.push(['---', '---', '--- PIEZAS OPCIONALES: CAJÓN INGLÉS CUBERTERO ---', '---', '---', '---', '-', '-', '-', '-', 'OPCIONAL', 'Fabricar solo si se aprueba presupuesto']);
        }
        data.push([
          idx + 1,
          projectMaterial,
          p.name,
          1,
          largo,
          ancho,
          c[0] ? 'D' : '',
          c[1] ? 'D' : '',
          c[2] ? 'D' : '',
          c[3] ? 'D' : '',
          p.id,
          p.nota || ''
        ]);
      });

      const ws = XLSX.utils.aoa_to_sheet(data);
      ws['!cols'] = [
        { wch: 5 },
        { wch: 18 },
        { wch: 40 },
        { wch: 8 },
        { wch: 12 },
        { wch: 12 },
        { wch: 6 },
        { wch: 6 },
        { wch: 6 },
        { wch: 6 },
        { wch: 14 },
        { wch: 50 }
      ];

      XLSX.utils.book_append_sheet(wb, ws, 'Despiece Individual');
      XLSX.writeFile(wb, `Despiece_Individual_${filterMod}.xlsx`);
    }
  };

  const exportCSV = (mode = viewMode) => {
    const sep = ';';
    if (mode === 'consolidated') {
      const headers = [
        'N',
        'MATERIAL',
        'DESCRIPCION',
        'CANT',
        'LARGO',
        'ANCHO',
        'L1',
        'L2',
        'A1',
        'A2',
        'REF_TALLER',
        'OBSERVACIONES'
      ].join(sep) + '\r\n';

      let hasSeparatedOptionalCSV = false;
      const rows = consolidatedParts.map((item, idx) => {
        const c = item.cantosCustom || [0, 1, 2, 3].map((i) => getInitialCantoState(item, i));
        const cL1 = c[0] ? 'D' : '';
        const cL2 = c[1] ? 'D' : '';
        const cA1 = c[2] ? 'D' : '';
        const cA2 = c[3] ? 'D' : '';
        const isOpt = item.isOptional || (item.refCode && item.refCode.startsWith('REF-OP'));
        let sepRow = '';
        if (isOpt && !hasSeparatedOptionalCSV) {
          hasSeparatedOptionalCSV = true;
          sepRow = [
            '---',
            `"${projectMaterial}"`,
            `"--- PIEZAS OPCIONALES: CAJÓN INGLÉS CUBERTERO ---"`,
            '---',
            '---',
            '---',
            '-',
            '-',
            '-',
            '-',
            'OPCIONAL',
            `"Fabricar solo si se aprueba presupuesto"`
          ].join(sep) + '\r\n';
        }

        return sepRow + [
          idx + 1,
          `"${projectMaterial}"`,
          `"${item.name}"`,
          item.cant,
          item.largo,
          item.ancho,
          cL1,
          cL2,
          cA1,
          cA2,
          item.refCode || `REF-${idx + 1}`,
          `"${item.nota || ''}"`
        ].join(sep);
      }).join('\r\n');

      const blob = new Blob(['\uFEFF' + 'sep=;\r\n' + headers + rows], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.setAttribute('download', `Plantilla_Corte_${filterMod}_${projectMaterial.replace(/\s+/g, '_')}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const headers = [
        'N',
        'MATERIAL',
        'DESCRIPCION',
        'CANT',
        'LARGO',
        'ANCHO',
        'L1',
        'L2',
        'A1',
        'A2',
        'ID_PIEZA',
        'OBSERVACIONES'
      ].join(sep) + '\r\n';

      let hasSeparatedOptionalIndivCSV = false;
      const rows = filteredParts.map((p, idx) => {
        const { largo, ancho } = getPartPlateDimensions(p);
        const c = p.cantosCustom || [0, 1, 2, 3].map((i) => getInitialCantoState(p, i));
        const isOpt = p.isOptional || (p.refCode && p.refCode.startsWith('REF-OP'));
        let sepRow = '';
        if (isOpt && !hasSeparatedOptionalIndivCSV) {
          hasSeparatedOptionalIndivCSV = true;
          sepRow = [
            '---',
            `"${projectMaterial}"`,
            `"--- PIEZAS OPCIONALES: CAJÓN INGLÉS CUBERTERO ---"`,
            '---',
            '---',
            '---',
            '-',
            '-',
            '-',
            '-',
            'OPCIONAL',
            `"Fabricar solo si se aprueba presupuesto"`
          ].join(sep) + '\r\n';
        }
        return sepRow + [
          idx + 1,
          `"${projectMaterial}"`,
          `"${p.name}"`,
          1,
          largo,
          ancho,
          c[0] ? 'D' : '',
          c[1] ? 'D' : '',
          c[2] ? 'D' : '',
          c[3] ? 'D' : '',
          p.id,
          `"${p.nota || ''}"`
        ].join(sep);
      }).join('\r\n');

      const blob = new Blob(['\uFEFF' + 'sep=;\r\n' + headers + rows], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.setAttribute('download', `Despiece_Individual_${filterMod}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const printOfficialSheet = () => {
    const printWin = window.open('', '_blank');
    if (!printWin) return;

    let hasSeparatedOptionalPdf = false;
    const rowsHtml = consolidatedParts.map((item, idx) => {
      const c = item.cantosCustom || [0, 1, 2, 3].map((i) => getInitialCantoState(item, i));
      const isOpt = item.isOptional || (item.refCode && item.refCode.startsWith('REF-OP'));
      let sepRow = '';
      if (isOpt && !hasSeparatedOptionalPdf) {
        hasSeparatedOptionalPdf = true;
        sepRow = `
          <tr style="background: #fef3c7; border-top: 2px solid #b45309; border-bottom: 2px solid #b45309;">
            <td colspan="12" style="text-align:center; font-weight:bold; color: #92400e; padding: 6px; font-size: 11px; letter-spacing: 0.5px;">
              ★ PIEZAS OPCIONALES: CAJÓN INGLÉS INTERIOR CUBERTERO (FABRICAR SOLO SI SE APRUEBA PRESUPUESTO) ★
            </td>
          </tr>
        `;
      }
      return sepRow + `
        <tr style="${isOpt ? 'background:#fffbeb;' : ''}">
          <td style="text-align:center; font-weight:bold;">${idx + 1}</td>
          <td>${projectMaterial}</td>
          <td><strong>${item.name}</strong></td>
          <td style="text-align:center; font-weight:bold;">${item.cant}</td>
          <td style="text-align:right;">${item.largo}</td>
          <td style="text-align:right;">${item.ancho}</td>
          <td style="text-align:center; font-weight:${c[0] ? 'bold' : 'normal'}; background:${c[0] ? '#f1f5f9' : '#fff'};">${c[0] ? 'D' : ''}</td>
          <td style="text-align:center; font-weight:${c[1] ? 'bold' : 'normal'}; background:${c[1] ? '#f1f5f9' : '#fff'};">${c[1] ? 'D' : ''}</td>
          <td style="text-align:center; font-weight:${c[2] ? 'bold' : 'normal'}; background:${c[2] ? '#f1f5f9' : '#fff'};">${c[2] ? 'D' : ''}</td>
          <td style="text-align:center; font-weight:${c[3] ? 'bold' : 'normal'}; background:${c[3] ? '#f1f5f9' : '#fff'};">${c[3] ? 'D' : ''}</td>
          <td style="text-align:center; font-weight:bold; color:${isOpt ? '#b45309' : '#0f172a'};">${item.refCode || 'REF'}</td>
          <td style="font-size:0.72rem; color:${isOpt ? '#92400e' : '#475569'};">${item.nota || ''}</td>
        </tr>
      `;
    }).join('');

    const totalPiezas = consolidatedParts.reduce((acc, it) => acc + it.cant, 0);

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Plantilla Oficial de Corte - ${filterMod}</title>
        <style>
          @page { size: landscape; margin: 10mm; }
          body { font-family: 'Segoe UI', Arial, sans-serif; margin: 15px; color: #0f172a; font-size: 11px; }
          .header-box { border: 2px solid #0f172a; padding: 10px 14px; margin-bottom: 12px; background: #ffffff; }
          .header-title { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; margin-bottom: 8px; }
          .header-title h1 { margin: 0; font-size: 18px; text-transform: uppercase; letter-spacing: 0.5px; }
          .meta-table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
          .meta-table td { padding: 3px 6px; border: 1px solid #cbd5e1; }
          .meta-label { font-weight: bold; background: #f8fafc; width: 13%; }
          table.main-table { width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 10.5px; }
          table.main-table th, table.main-table td { border: 1px solid #0f172a; padding: 4px 6px; }
          table.main-table th { background: #f1f5f9; font-weight: bold; text-align: center; }
          .th-group { background: #e2e8f0; font-size: 10px; letter-spacing: 0.5px; }
          .legend { font-size: 9.5px; color: #475569; line-height: 1.45; border-top: 1px dashed #cbd5e1; padding-top: 6px; }
          @media print {
            body { margin: 0; }
          }
        </style>
      </head>
      <body>
        <div class="header-box">
          <div class="header-title">
            <div>
              <h1>PLANILLA DE DESPIECE Y CORTE PROFESIONAL</h1>
              <div style="font-size: 11px; color: #475569;">Proyecto: Cocina Integral Monolítica | Módulo: <strong>${filterMod}</strong></div>
            </div>
            <div style="text-align: right; font-size: 11px;">
              <div>Fecha: <strong>${new Date().toLocaleDateString('es-CO')}</strong></div>
              <div>Total: <strong>${totalPiezas} piezas (${consolidatedParts.length} referencias)</strong></div>
            </div>
          </div>
          <table class="meta-table">
            <tr>
              <td class="meta-label">CLIENTE:</td>
              <td style="width: 37%;">Proyecto Residencial</td>
              <td class="meta-label">CELULAR:</td>
              <td>—</td>
            </tr>
            <tr>
              <td class="meta-label">MATERIAL:</td>
              <td><strong>${projectMaterial}</strong></td>
              <td class="meta-label">FIRMA CLIENTE:</td>
              <td style="border-bottom: 1px solid #000;"></td>
            </tr>
          </table>
        </div>

        <table class="main-table">
          <thead>
            <tr>
              <th rowspan="2" style="width: 28px;">N</th>
              <th rowspan="2" style="width: 15%;">MATERIAL</th>
              <th rowspan="2" style="width: 25%;">DESCRIPCION</th>
              <th colspan="3" class="th-group">PIEZAS A CORTAR (mm)</th>
              <th colspan="4" class="th-group">TAPACANTOS</th>
              <th rowspan="2" style="width: 11%;">REF. TALLER</th>
              <th rowspan="2">OBSERVACIONES</th>
            </tr>
            <tr>
              <th style="width: 45px;">CANT</th>
              <th style="width: 55px;">LARGO</th>
              <th style="width: 55px;">ANCHO</th>
              <th style="width: 30px;">L1</th>
              <th style="width: 30px;">L2</th>
              <th style="width: 30px;">A1</th>
              <th style="width: 30px;">A2</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <div class="legend">
          <strong>Convenciones de Taller:</strong><br/>
          • <strong>TAPACANTOS:</strong> L1 y L2 (cantos longitudinales a lo largo de la veta) | A1 y A2 (cantos transversales a lo ancho). Valor <strong>D</strong> = Canto Delgado (0.5 mm) | Vacío = Sin canto.<br/>
          • <strong>FONDOS DE CAJÓN:</strong> Se cortan en melamina maciza de 15 mm fijados directamente a los laterales (no requieren ranuras de 3 mm para garantizar resistencia y evitar pandeo en caceroleras de 70 cm).<br/>
          • <strong>MECANIZADOS / BISAGRAS:</strong> Perforaciones de cazoletas (35 mm) y ensamble se realizan en banco de trabajo según replanteo físico.
        </div>

        <script>
          window.onload = function() { window.print(); }
        </script>
      </body>
      </html>
    `);
    printWin.document.close();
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
                  onClick={() => setIsTranslucent(!isTranslucent)}
                  style={{
                    padding: '7px 8px',
                    background: isTranslucent ? '#0284c7' : '#0f172a',
                    color: 'white',
                    border: '1px solid #334155',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.72rem',
                    fontWeight: isTranslucent ? 'bold' : 'normal'
                  }}
                >
                  {isTranslucent ? '🧊 Modo Sólido' : '🔍 Transparencia'}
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
            <div style={{ width: '1px', height: '18px', background: '#334155', margin: '0 2px' }} />
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setThemePickerOpen(!themePickerOpen)}
                title="Cambiar acabado y textura de melamina (Render 3D)"
                style={{
                  padding: '6px 12px',
                  background: themePickerOpen ? '#0284c7' : '#1e293b',
                  color: themePickerOpen ? 'white' : '#38bdf8',
                  border: '1px solid #0284c7',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '0.74rem',
                  fontWeight: 'bold',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <span>🎨</span>
                <span>{activeTheme.name}</span>
                <span style={{ fontSize: '0.62rem' }}>{themePickerOpen ? '▲' : '▼'}</span>
              </button>

              {/* Popover Flotante de Selección Rápida de Temas */}
              {themePickerOpen && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: '42px',
                    right: '0',
                    width: '320px',
                    background: '#090d16',
                    border: '1px solid #38bdf8',
                    borderRadius: '10px',
                    padding: '12px',
                    boxShadow: '0 12px 32px rgba(0,0,0,0.85)',
                    zIndex: 250,
                    backdropFilter: 'blur(12px)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 'bold', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <span>🎨</span> Acabado de Melamina
                    </span>
                    <button
                      onClick={() => setThemePickerOpen(false)}
                      style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '0.8rem' }}
                    >
                      ✕
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', marginBottom: '8px', background: '#020617', padding: '3px', borderRadius: '6px' }}>
                    <button
                      onClick={() => setThemeCategory('bicolor')}
                      style={{
                        padding: '4px 6px',
                        fontSize: '0.66rem',
                        borderRadius: '4px',
                        border: 'none',
                        background: themeCategory === 'bicolor' ? '#0284c7' : 'transparent',
                        color: themeCategory === 'bicolor' ? 'white' : '#94a3b8',
                        cursor: 'pointer',
                        fontWeight: themeCategory === 'bicolor' ? 'bold' : 'normal'
                      }}
                    >
                      🎨 Combinados
                    </button>
                    <button
                      onClick={() => setThemeCategory('unicolor')}
                      style={{
                        padding: '4px 6px',
                        fontSize: '0.66rem',
                        borderRadius: '4px',
                        border: 'none',
                        background: themeCategory === 'unicolor' ? '#0284c7' : 'transparent',
                        color: themeCategory === 'unicolor' ? 'white' : '#94a3b8',
                        cursor: 'pointer',
                        fontWeight: themeCategory === 'unicolor' ? 'bold' : 'normal'
                      }}
                    >
                      🪵 Color Único
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', maxHeight: '200px', overflowY: 'auto' }}>
                    {filteredThemes.map((t) => {
                      const isActive = t.id === currentThemeId;
                      return (
                        <div
                          key={t.id}
                          onClick={() => {
                            handleSelectTheme(t);
                            setThemePickerOpen(false);
                          }}
                          style={{
                            padding: '6px 8px',
                            background: isActive ? '#1e293b' : '#0f172a',
                            border: isActive ? '1.5px solid #38bdf8' : '1px solid #1e293b',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                          }}
                        >
                          {t.category === 'bicolor' ? (
                            <div style={{ width: '20px', height: '20px', borderRadius: '50%', overflow: 'hidden', display: 'flex', border: '1px solid #64748b', flexShrink: 0 }}>
                              <div style={{ width: '50%', height: '100%', background: t.front.hex }} />
                              <div style={{ width: '50%', height: '100%', background: t.carcass.hex }} />
                            </div>
                          ) : (
                            <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: t.front.hex, border: '1px solid #64748b', flexShrink: 0 }} />
                          )}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span style={{ fontSize: '0.72rem', fontWeight: isActive ? 'bold' : 'normal', color: isActive ? '#38bdf8' : '#f8fafc' }}>
                                {t.name}
                              </span>
                              <span style={{ fontSize: '0.56rem', color: '#94a3b8' }}>{t.tag}</span>
                            </div>
                            <div style={{ fontSize: '0.60rem', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {t.subtitle}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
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

          {/* SELECCIÓN DE TEMAS Y ACABADOS (RENDER 3D) */}
          <div style={{ marginBottom: '12px', background: '#090d16', padding: '10px', borderRadius: '8px', border: '1px solid #1e293b' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.76rem', fontWeight: 'bold', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span>🎨</span> Acabados y Texturas (Render 3D)
              </span>
              <span style={{ fontSize: '0.62rem', background: '#0284c7', color: 'white', padding: '1px 6px', borderRadius: '4px', fontWeight: 'bold' }}>
                {activeTheme.tag}
              </span>
            </div>

            {/* Selector de Categoría: Bicolor vs Unicolor */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', marginBottom: '8px', background: '#020617', padding: '3px', borderRadius: '6px' }}>
              <button
                onClick={() => setThemeCategory('bicolor')}
                style={{
                  padding: '5px 4px',
                  fontSize: '0.68rem',
                  borderRadius: '4px',
                  border: 'none',
                  background: themeCategory === 'bicolor' ? '#0284c7' : 'transparent',
                  color: themeCategory === 'bicolor' ? 'white' : '#94a3b8',
                  cursor: 'pointer',
                  fontWeight: themeCategory === 'bicolor' ? 'bold' : 'normal'
                }}
              >
                🎨 Combinados (Bicolor)
              </button>
              <button
                onClick={() => setThemeCategory('unicolor')}
                style={{
                  padding: '5px 4px',
                  fontSize: '0.68rem',
                  borderRadius: '4px',
                  border: 'none',
                  background: themeCategory === 'unicolor' ? '#0284c7' : 'transparent',
                  color: themeCategory === 'unicolor' ? 'white' : '#94a3b8',
                  cursor: 'pointer',
                  fontWeight: themeCategory === 'unicolor' ? 'bold' : 'normal'
                }}
              >
                🪵 Color Único
              </button>
            </div>

            {/* Listado de temas */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', maxHeight: '180px', overflowY: 'auto', paddingRight: '2px' }}>
              {filteredThemes.map((t) => {
                const isActive = t.id === currentThemeId;
                return (
                  <div
                    key={t.id}
                    onClick={() => handleSelectTheme(t)}
                    style={{
                      padding: '6px 8px',
                      background: isActive ? '#1e293b' : '#0f172a',
                      border: isActive ? '1.5px solid #38bdf8' : '1px solid #1e293b',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {t.category === 'bicolor' ? (
                      <div style={{ width: '22px', height: '22px', borderRadius: '50%', overflow: 'hidden', display: 'flex', border: '1px solid #64748b', flexShrink: 0 }}>
                        <div style={{ width: '50%', height: '100%', background: t.front.hex }} title={`Frentes: ${t.front.name}`} />
                        <div style={{ width: '50%', height: '100%', background: t.carcass.hex }} title={`Casco: ${t.carcass.name}`} />
                      </div>
                    ) : (
                      <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: t.front.hex, border: '1px solid #64748b', flexShrink: 0 }} />
                    )}

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: isActive ? 'bold' : 'normal', color: isActive ? '#38bdf8' : '#f8fafc' }}>
                          {t.name}
                        </span>
                        <span style={{ fontSize: '0.58rem', background: isActive ? '#0284c7' : '#1e293b', color: '#cbd5e1', padding: '1px 4px', borderRadius: '3px' }}>
                          {t.tag}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.62rem', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {t.subtitle}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Campo editable de Material para Taller */}
          <div style={{ marginBottom: '8px' }}>
            <label style={{ fontSize: '0.66rem', color: '#94a3b8', display: 'block', marginBottom: '3px' }}>
              Material de corte (editable):
            </label>
            <input
              type="text"
              value={projectMaterial}
              onChange={(e) => setProjectMaterial(e.target.value)}
              placeholder="Ej: Melamina 15 mm"
              style={{
                width: '100%',
                padding: '6px 8px',
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '5px',
                color: '#f8fafc',
                fontSize: '0.74rem',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Botones de Descarga Excel (.XLSX), CSV y Planilla Oficial PDF */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
            <button
              onClick={() => exportExcel(viewMode)}
              style={{
                padding: '9px 4px',
                background: '#16a34a',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '0.72rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '3px'
              }}
              title="Descargar archivo Excel nativo (.XLSX) con tabla formateada y columnas ajustadas"
            >
              <span>📊</span> Excel (.xlsx)
            </button>
            <button
              onClick={() => exportCSV(viewMode)}
              style={{
                padding: '9px 4px',
                background: '#059669',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '0.72rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '3px'
              }}
              title="Descargar archivo delimitado (.CSV) con directiva sep=; para apertura directa en Excel"
            >
              <span>⬇️</span> CSV
            </button>
            <button
              onClick={printOfficialSheet}
              style={{
                padding: '9px 4px',
                background: '#0284c7',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '0.72rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '3px'
              }}
              title="Abrir plantilla oficial formateada para imprimir o guardar como PDF"
            >
              <span>📄</span> PDF
            </button>
          </div>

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
                {consolidatedParts.map((item, idx) => {
                  const isSelected = selectedPart?.id === item.id;
                  const isOpt = item.isOptional || item.refCode?.startsWith('REF-OP');
                  const isFirstOpt = isOpt && (idx === 0 || !(consolidatedParts[idx - 1]?.isOptional || consolidatedParts[idx - 1]?.refCode?.startsWith('REF-OP')));
                  return (
                    <React.Fragment key={item.id}>
                      {isFirstOpt && (
                        <tr style={{ background: '#78350f', borderTop: '2px solid #f59e0b', borderBottom: '1px solid #f59e0b' }}>
                          <td colSpan={5} style={{ padding: '6px 8px', color: '#fef08a', fontWeight: 'bold', fontSize: '0.68rem', letterSpacing: '0.5px', textAlign: 'center' }}>
                            ★ PIEZAS OPCIONALES: CAJÓN INGLÉS CUBERTERO (4 REFERENCIAS) ★
                          </td>
                        </tr>
                      )}
                      <tr
                        onClick={() => {
                          setSelectedPart((prev) => (prev?.id === item.id ? null : item));
                        }}
                        style={{
                          borderBottom: '1px solid #1e293b',
                          cursor: 'pointer',
                          background: isSelected ? 'rgba(239, 68, 68, 0.28)' : (isOpt ? 'rgba(245, 158, 11, 0.08)' : 'transparent'),
                          borderLeft: isSelected ? '3px solid #ef4444' : (isOpt ? '3px solid #f59e0b' : '3px solid transparent')
                        }}
                      >
                        <td style={{ padding: '6px', fontWeight: 'bold', color: isSelected ? '#ef4444' : (isOpt ? '#fbbf24' : '#38bdf8') }}>
                          <span style={{ marginRight: '4px' }}>👁️</span>{item.refCode}
                        </td>
                        <td style={{ padding: '6px', color: '#f1f5f9', fontWeight: '500' }}>
                          {item.name}
                          {isOpt && <span style={{ marginLeft: '6px', background: '#d97706', color: '#fff', fontSize: '0.58rem', padding: '1px 5px', borderRadius: '4px', textTransform: 'uppercase' }}>Opcional</span>}
                        </td>
                        <td style={{ padding: '6px', textAlign: 'center' }}>
                          <span style={{ background: isOpt ? '#d97706' : '#0284c7', color: 'white', padding: '2px 7px', borderRadius: '10px', fontSize: '0.68rem', fontWeight: 'bold' }}>
                            {item.cant}
                          </span>
                        </td>
                        <td style={{ padding: '6px', whiteSpace: 'nowrap', color: '#cbd5e1' }}>
                          {item.largo} × {item.ancho} ({item.espesor}mm)
                        </td>
                        <td style={{ padding: '6px', color: '#94a3b8' }}>{item.canto}</td>
                      </tr>
                    </React.Fragment>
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
                {filteredParts.map((p, idx) => {
                  const isSelected = selectedPart?.id === p.id;
                  const { largo, ancho, espesor } = getPartPlateDimensions(p);
                  const isOpt = p.isOptional || p.refCode?.startsWith('REF-OP');
                  const isFirstOpt = isOpt && (idx === 0 || !(filteredParts[idx - 1]?.isOptional || filteredParts[idx - 1]?.refCode?.startsWith('REF-OP')));
                  return (
                    <React.Fragment key={p.id}>
                      {isFirstOpt && (
                        <tr style={{ background: '#78350f', borderTop: '2px solid #f59e0b', borderBottom: '1px solid #f59e0b' }}>
                          <td colSpan={4} style={{ padding: '6px 8px', color: '#fef08a', fontWeight: 'bold', fontSize: '0.68rem', letterSpacing: '0.5px', textAlign: 'center' }}>
                            ★ PIEZAS OPCIONALES: CAJÓN INGLÉS CUBERTERO (5 PIEZAS 3D) ★
                          </td>
                        </tr>
                      )}
                      <tr
                        onClick={() => {
                          setSelectedPart((prev) => (prev?.id === p.id ? null : p));
                        }}
                        style={{
                          borderBottom: '1px solid #1e293b',
                          cursor: 'pointer',
                          background: isSelected ? 'rgba(239, 68, 68, 0.28)' : (isOpt ? 'rgba(245, 158, 11, 0.08)' : 'transparent'),
                          borderLeft: isSelected ? '3px solid #ef4444' : (isOpt ? '3px solid #f59e0b' : '3px solid transparent')
                        }}
                      >
                        <td style={{ padding: '6px', fontWeight: 'bold', color: isSelected ? '#ef4444' : (isOpt ? '#fbbf24' : '#cbd5e1') }}>
                          <span style={{ marginRight: '4px' }}>👁️</span>{p.id}
                        </td>
                        <td style={{ padding: '6px', color: '#f1f5f9' }}>
                          {p.name}
                          {isOpt && <span style={{ marginLeft: '6px', background: '#d97706', color: '#fff', fontSize: '0.58rem', padding: '1px 5px', borderRadius: '4px', textTransform: 'uppercase' }}>Opcional</span>}
                        </td>
                        <td style={{ padding: '6px', whiteSpace: 'nowrap', color: '#94a3b8' }}>{largo} × {ancho} ({espesor}mm)</td>
                        <td style={{ padding: '6px', color: '#94a3b8' }}>{p.canto}</td>
                      </tr>
                    </React.Fragment>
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
