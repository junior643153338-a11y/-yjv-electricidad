import * as T from "./vendor/three.module.min.js";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";

const red = 0xdf1027,
  black = 0x101520,
  glass = 0x142940,
  metal = 0x95a5b6,
  white = 0xdde7ef;
const materials = new Map();
function material(color) {
  if (!materials.has(color)) {
    const paint = [red, white, glass, metal].includes(color);
    materials.set(
      color,
      new T.MeshStandardMaterial({
        color,
        roughness: paint ? 0.29 : 0.74,
        metalness: paint ? 0.38 : 0.05,
      }),
    );
  }
  return materials.get(color);
}
export function group(parent, x = 0, y = 0, z = 0) {
  const child = new T.Group();
  parent.add(child);
  child.position.set(x, y, z);
  return child;
}
function piece(parent, color, x, y, z, w, h, d, r = 0) {
  const geometry = r
    ? new RoundedBoxGeometry(w, h, d, 2, r)
    : new T.BoxGeometry(w, h, d);
  const mesh = new T.Mesh(geometry, material(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function wheels(parent, axles, width, r) {
  for (const x of axles)
    for (const sign of [-1, 1]) {
      const wheel = group(parent, x, r, sign * width);
      for (const [radius, depth, color] of [
        [1, 0.57, black],
        [0.65, 0.59, metal],
        [0.49, 0.61, glass],
        [0.34, 0.63, metal],
      ]) {
        const disc = new T.Mesh(
          new T.CylinderGeometry(radius * r, radius * r, depth * r, 32),
          material(color),
        );
        disc.rotation.x = Math.PI / 2;
        disc.castShadow = true;
        wheel.add(disc);
      }
    }
}
const badge = new T.TextureLoader().load("logo.png");
badge.colorSpace = T.SRGBColorSpace;
function logo(parent, x, y, z, width) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(width, width * 0.446),
    new T.MeshBasicMaterial({ map: badge, transparent: true }),
  );
  mesh.position.set(x, y, z);
  parent.add(mesh);
}
export function parcel(parent, x, y, z) {
  const box = group(parent, x, y, z);
  piece(box, 0xc88a49, 0, 0.52, 0, 0.78, 1.04, 0.78, 0.018);
  piece(box, 0xf1bf81, 0, 0.52, 0, 0.14, 1.05, 0.79);
  piece(box, white, 0, 0.7, 0.4, 0.48, 0.26, 0.01);
  for (let i = 0; i < 8; i++)
    piece(
      box,
      black,
      -0.16 + i * 0.044,
      0.7,
      0.41,
      i % 3 ? 0.012 : 0.027,
      0.14,
      0.01,
    );
  return box;
}
export function truck(parent) {
  const body = group(parent);
  piece(body, black, 0, 0.93, 0, 9.1, 0.38, 1.88, 0.09);
  wheels(body, [-3.35, -1.56, 2.62, 3.82], 1, 0.49);
  piece(body, red, -3.55, 2.16, 0, 2.18, 3.24, 2.26, 0.21);
  piece(body, red, -3.42, 3.74, 0, 1.82, 0.6, 2.2, 0.24);
  piece(body, glass, -3.83, 2.83, 0, 1.76, 1.05, 2.31, 0.14);
  piece(body, black, -4.65, 1.51, 0, 0.14, 1.28, 1.78, 0.06);
  for (let i = 0; i < 6; i++)
    piece(body, metal, -4.73, 1.05 + i * 0.18, 0, 0.05, 0.045, 1.66);
  piece(body, red, -4.63, 0.65, 0, 0.2, 0.32, 2.32, 0.08);
  for (const sign of [-1, 1]) {
    piece(body, white, -4.75, 0.84, sign * 0.9, 0.07, 0.23, 0.43, 0.04);
    piece(body, black, -4.5, 2.7, sign * 1.27, 0.24, 0.49, 0.16, 0.06);
    piece(body, red, -4.55, 2.83, sign * 1.11, 0.1, 1.1, 0.1);
    piece(body, metal, 0.5, 0.69, sign * 0.94, 2.73, 0.78, 0.45, 0.1);
    piece(body, black, -3.15, 2.14, sign * 1.14, 0.23, 0.06, 0.04);
  }
  logo(body, -3.58, 1.72, 1.14, 1.18);
  const hold = group(body, 1.12, 2.53, 0);
  const door = group(hold);
  for (const sign of [-1, 1]) {
    piece(hold, 0x183758, 0, sign * 1.34, 0, 6.85, 0.08, 2.38);
    piece(hold, 0x183758, sign * 3.39, 0, 0, 0.08, 2.76, 2.38);
    piece(
      sign > 0 ? door : hold,
      0x183758,
      0,
      0,
      sign * 1.15,
      6.85,
      2.76,
      0.08,
    );
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 32; i++)
      piece(
        sign > 0 ? door : hold,
        0x21456b,
        -3.32 + i * 0.214,
        0,
        sign * 1.2,
        0.095,
        2.61,
        0.07,
      );
    piece(hold, metal, 3.45, 0, sign * 0.64, 0.05, 2.64, 0.06);
  }
  logo(door, 0, 0, 1.25, 3.9);
  return { body, door };
}
export function car(parent) {
  const body = group(parent);
  piece(body, white, 0, 0.66, 0, 4.35, 0.74, 1.84, 0.24);
  piece(body, glass, 0.27, 1.11, 0, 2.82, 0.92, 1.69, 0.36);
  piece(body, white, 0.29, 1.54, 0, 2, 0.11, 1.42, 0.055);
  piece(body, black, -2.14, 0.6, 0, 0.14, 0.38, 1.24, 0.06);
  piece(body, glass, 0, 0.35, 0, 4.19, 0.14, 1.83, 0.06);
  for (const sign of [-1, 1]) {
    piece(body, white, 0.24, 1.26, sign * 0.83, 0.085, 0.52, 0.047);
    piece(body, glass, -1, 1.19, sign * 0.93, 0.28, 0.13, 0.23, 0.055);
    piece(body, black, -2.14, 0.8, sign * 0.61, 0.11, 0.16, 0.5, 0.04);
    piece(body, 0xfcffff, -2.205, 0.83, sign * 0.61, 0.03, 0.046, 0.41);
    piece(body, red, 2.14, 0.8, sign * 0.63, 0.1, 0.19, 0.45, 0.045);
    for (const x of [0.06, 1])
      piece(body, glass, x, 0.94, sign * 0.915, 0.2, 0.04, 0.03);
  }
  wheels(body, [-1.41, 1.39], 0.885, 0.398);
  return body;
}
export function vessel(parent) {
  const ship = group(parent);
  piece(ship, 0x122a47, 0, 0.84, 0, 10, 1.45, 2.9, 0.53);
  piece(ship, red, 0, 0.23, 0, 9.55, 0.44, 2.77, 0.21);
  piece(ship, white, 3.44, 2.42, 0, 1.04, 2.3, 2.11);
  piece(ship, glass, 3.44, 3.32, 0, 1.13, 0.32, 2.24);
  piece(ship, white, 3.44, 3.55, 0, 1.23, 0.15, 2.32);
  piece(ship, metal, 3.44, 4, 0, 0.09, 1, 0.09);
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 5; i++)
      for (let k = 0; k < 3; k++) {
        piece(
          ship,
          [red, 0x1a4776, 0xc47536, metal][(j * 3 + i + k) % 4],
          -3.8 + i * 1.41,
          1.91 + j * 0.74,
          (k - 1) * 0.86,
          1.37,
          0.7,
          0.82,
          0.035,
        );
      }
  logo(ship, 0, 0.94, 1.46, 1.76);
  return ship;
}
