/* Datos iniciales de la versión de prueba: cliente ficticio y precios de ejemplo (edítalos en Catálogo). */
(function (root) {
  var t = 1;
  var SEED = {
    config: { id: 'config', iva: 21, validezDias: 30, empresa: 'YJV Clima y Confort', direccion: 'Calle Ribadavia 31, Local 4, 28029 Madrid', telefono: '643 153 338', email: '', cif: '', garantia: 'Garantía de la instalación: 2 años.', updatedAt: t },
    clientes: [
      { id: 'cli-demo-juan', nombre: 'Juan Pérez', email: 'junior643153338@gmail.com', telefono: '600 000 001', direccion: 'Calle Ficticia 1, Madrid', notas: 'Cliente ficticio de prueba (el correo es el tuyo).', updatedAt: t },
      { id: 'cli-demo-laura', nombre: 'Laura Gómez', email: 'junior643153338@gmail.com', telefono: '600 000 002', direccion: 'Calle Inventada 2, Madrid', notas: 'Cliente ficticio de prueba.', updatedAt: t }
    ],
    equipos: [
      { id: 'eq-haier-rp25', marca: 'Haier', modelo: 'Revive Plus 25', tipo: '1x1', frigorias: 2150, kw: 2.5, precio: 460, updatedAt: t },
      { id: 'eq-haier-rp35', marca: 'Haier', modelo: 'Revive Plus 35', tipo: '1x1', frigorias: 3010, kw: 3.5, precio: 520, updatedAt: t },
      { id: 'eq-haier-fp35', marca: 'Haier', modelo: 'Flexis Plus 35', tipo: '1x1', frigorias: 3010, kw: 3.5, precio: 690, updatedAt: t },
      { id: 'eq-haier-rp50', marca: 'Haier', modelo: 'Revive Plus 50', tipo: '1x1', frigorias: 4300, kw: 5, precio: 790, updatedAt: t },
      { id: 'eq-daikin-ftxf35', marca: 'Daikin', modelo: 'Sensira FTXF35', tipo: '1x1', frigorias: 3010, kw: 3.5, precio: 640, updatedAt: t },
      { id: 'eq-mitsu-hr35', marca: 'Mitsubishi', modelo: 'MSZ-HR35', tipo: '1x1', frigorias: 3010, kw: 3.5, precio: 610, updatedAt: t }
    ],
    instalaciones: [
      { id: 'ins-basica-1x1', nombre: 'Instalación básica split 1x1', tipo: '1x1', precio: 250, incluye: { tuberia: 3 }, updatedAt: t },
      { id: 'ins-conductos', nombre: 'Instalación de conductos', tipo: 'conductos', precio: 900, incluye: { tuberia: 5 }, updatedAt: t }
    ],
    extras: [
      { id: 'ext-tuberia', nombre: 'Tubería frigorífica', clave: 'tuberia', sinonimos: 'tubo|linea frigorifica|linea', unidad: 'm', precio: 25, updatedAt: t },
      { id: 'ext-canaleta', nombre: 'Canaleta', clave: 'canaleta', sinonimos: 'canal|embellecedor', unidad: 'm', precio: 12, updatedAt: t },
      { id: 'ext-bomba', nombre: 'Bomba de condensados', clave: 'bomba', unidad: 'ud', precio: 85, updatedAt: t },
      { id: 'ext-soporte', nombre: 'Soporte de suelo', clave: 'soporte', unidad: 'ud', precio: 35, updatedAt: t }
    ],
    presupuestos: [], citas: [], envios: []
  };
  if (typeof module === 'object' && module.exports) module.exports = SEED; else root.YJV_SEED = SEED;
})(typeof self !== 'undefined' ? self : this);
