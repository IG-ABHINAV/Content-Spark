import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Link, useLocation } from 'react-router-dom';
import { railContext, rideResolution } from './railMotion';
import { nextRailTree, railChoice, tracksidePilot } from './railTree';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import RailwayFallback from './RailwayFallback';
import './railway-scene.css';

const labels = ['Idea', 'Draft', 'Schedule', 'Export'];
const branches = ['Templates', 'Depot', 'Signal Tower'];
const paint = ['#fff1d9', '#f4e2cc', '#ed5826', '#be341b'];
const iron = '#3d3630';
const brass = '#c79c5f';
const paper = '#f6eee6';
const tau = Math.PI * 2;
const vec = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
const smooth = (x) => THREE.MathUtils.smoothstep(x, 0, 1);

// Local, seeded details: the same table, stones and trees on every visit.
function makeSet(scene, pilot) {
  let seed = 42;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const assets = new Set();
  const keep = (asset) => {
    assets.add(asset);
    return asset;
  };
  const cube = keep(new THREE.BoxGeometry());
  const drum = keep(new THREE.CylinderGeometry(0.5, 0.5, 1, 16));
  const pebble = keep(new THREE.IcosahedronGeometry(0.5, 0));
  const colors = new Map();
  const material = (color) => {
    if (!colors.has(color)) colors.set(color, keep(new THREE.MeshLambertMaterial({ color })));
    return colors.get(color);
  };
  const group = (parent, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  function mesh(parent, shape, color, x, y, z) {
    const obj = new THREE.Mesh(shape, color.isMaterial ? color : material(color));
    obj.position.set(x, y, z);
    obj.castShadow = obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }
  const box = (parent, color, x, y, z, w, h, d, geometry = cube) => {
    const obj = mesh(parent, geometry, color, x, y, z);
    obj.scale.set(w, h, d);
    return obj;
  };
  const round = (parent, color, x, y, z, w, h, d, r) =>
    mesh(parent, keep(new RoundedBoxGeometry(w, h, d, 2, r)), color, x, y, z);

  // Combine fixed parts sharing a primitive into one draw per shape, not per sleeper or leaf.
  const batchMaterial = keep(new THREE.MeshLambertMaterial());
  function batch(parent) {
    parent.updateWorldMatrix(true, true);
    const inverse = parent.matrixWorld.clone().invert();
    for (const geometry of [cube, drum, pebble]) {
      const parts = [];
      parent.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry === geometry) parts.push(o); });
      if (parts.length < 2) continue;
      const instances = new THREE.InstancedMesh(geometry, batchMaterial, parts.length);
      keep(instances);
      instances.castShadow = instances.receiveShadow = true;
      parts.forEach((part, i) => {
        instances.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(inverse, part.matrixWorld));
        instances.setColorAt(i, part.material.color);
        part.removeFromParent();
      });
      parent.add(instances);
    }
  }

  function texture(width, height, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d'), width, height);
    const map = keep(new THREE.CanvasTexture(canvas));
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  function decal(parent, map, width, height, x, y, z, opacity = 1) {
    const ink = keep(new THREE.MeshBasicMaterial({
      map, transparent: true, opacity, depthWrite: false, fog: true,
    }));
    const sticker = mesh(parent, keep(new THREE.PlaneGeometry(width, height)), ink, x, y, z);
    sticker.castShadow = sticker.receiveShadow = false;
    return sticker;
  }

  const terrain = group(scene);
  const fibers = texture(512, 512, (ctx, w, h) => {
    const image = ctx.createImageData(w, h);
    for (let i = 0; i < image.data.length; i += 4) {
      const grain = random() * 12 - 6;
      image.data.set([245 + grain, 229 + grain, 210 + grain, 255], i);
    }
    ctx.putImageData(image, 0, 0);
  });
  fibers.wrapS = fibers.wrapT = THREE.RepeatWrapping;
  fibers.repeat.set(16, 16);
  const ground = mesh(terrain, keep(new THREE.PlaneGeometry(240, 240)),
    keep(new THREE.MeshLambertMaterial({ map: fibers })), 0, 0, 0);
  ground.rotation.x = -Math.PI / 2;
  ground.castShadow = false;

  const shade = texture(128, 128, (ctx) => {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, '#492c16');
    gradient.addColorStop(0.55, '#492c1680');
    gradient.addColorStop(1, '#492c1600');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  });
  function shadow(parent, x, z, w, d, opacity) {
    const plane = decal(parent, shade, w, d, x, 0.025, z, opacity);
    plane.rotation.x = -Math.PI / 2;
  }

  // The initial four centres lie on the straight section; the engine rounds the bend on scroll.
  const points = [
    [-23, 24], [-14, 18.4], [-10, 15.6], [-6, 13.65], [-3.6, 12.45],
    [0.6, 10.38], [4.8, 8.31], [9, 6.24], [12.4, 4.2], [13.35, 1.3],
    [11.9, -0.65], [7.5, -1.35], [2, -2.6], [0.7, -5.9], [3.4, -9.3],
    [8, -13.4], [12, -19], [10, -26], [5, -36], [9, -49], [18, -65],
  ];
  function layTrack(nodes, siding = false) {
    const path = new THREE.CatmullRomCurve3(nodes.map(([x, z]) => vec(x, 0, z)));
    path.arcLengthDivisions = (nodes.length - 1) * 100;
    const length = path.getLength();
    const count = Math.ceil(length / 0.48);
    const rails = [[], []];
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      const p = path.getPointAt(u);
      const t = path.getTangentAt(u);
      const angle = Math.atan2(-t.z, t.x);
      const cross = vec(-t.z, 0, t.x);
      const place = (color, y, w, h, d) => {
        const sleeper = box(terrain, color, p.x, y, p.z, w, h, d);
        sleeper.rotation.y = angle;
      };
      place('#bfa88f', 0.02, 0.63, 0.065, 2.05);
      place(i % 3 ? '#705344' : '#936e52', 0.085, 0.21, 0.10, 1.94);
      [-1, 1].forEach((side, r) => {
        const center = p.clone().addScaledVector(cross, side * 0.68);
        center.y = siding ? 0.18 : 0.2;
        rails[r].push(center);
        box(terrain, '#504435', center.x, 0.145, center.z, 0.23, 0.05, 0.23).rotation.y = angle;
        for (let j = 0; j < 3; j++) {
          const q = p.clone().addScaledVector(cross, side * (0.87 + random() * 0.28));
          q.addScaledVector(t, random() * 0.48);
          box(terrain, j === 1 ? '#ad9173' : '#d3baa0', q.x, 0.045, q.z,
            0.13 + random() * 0.16, 0.14, 0.22, pebble).rotation.y = random() * tau;
        }
      });
    }
    rails.forEach((line) => {
      const curve = new THREE.CatmullRomCurve3(line);
      mesh(terrain, keep(new THREE.TubeGeometry(curve, count, 0.063, 6)), '#514b43', 0, 0, 0);
      mesh(terrain, keep(new THREE.TubeGeometry(curve, count, 0.042, 5)), '#cead78', 0, 0.049, 0);
    });
    return path;
  }
  layTrack([[1, 10.2], [3.6, 10.85], [7.5, 12.5], [10, 16], [10, 21], [8, 26],
    [2, 33], [-3, 42], [-1, 52], [4, 70]], true);
  layTrack([[-15, 18.9], [-13.1, 16.5], [-12.1, 14.2], [-11.5, 11]], true);
  layTrack([[6, -1.65], [3.9, -0.65], [2, 0.44], [-1.8, 1.25], [-4.4, 2.1]], true);
  const track = layTrack(points);
  const trackLength = track.getLength();
  const start = track.getLengths()[400]; // Distance to the fifth control point.

  function facade() {
    const g = group(terrain, 8.25, 0, -5.35);
    g.rotation.y = -0.26;
    shadow(g, 0, 0, 11.4, 6.4, 0.52);
    const stone = '#edcfaa';
    const wall = '#f5e6cd';
    box(g, wall, 0, 1.56, 0, 7.15, 3.12, 3.1);
    box(g, '#ad8563', 0, 0.11, 0.4, 7.7, 0.22, 3.9);
    const gable = new THREE.Shape();
    gable.moveTo(-3.56, 3.08);
    gable.lineTo(0, 5.16);
    gable.lineTo(3.56, 3.08);
    mesh(g, keep(new THREE.ExtrudeGeometry(gable, { depth: 3.1, bevelEnabled: false })), wall, 0, 0, -1.55);
    for (const side of [-1, 1]) {
      const roof = group(g, side * 1.93, 4.1);
      roof.rotation.z = -side * 0.53;
      box(roof, '#ac381d', 0, 0, 0, 4.64, 0.21, 3.97);
      for (let i = -11; i <= 11; i++) {
        box(roof, i % 2 ? '#c74d25' : '#d3522c', 0, 0.1, i * 0.17, 4.64, 0.12, 0.165);
      }
      for (let i = -6; i <= 6; i++) {
        box(roof, '#eb7649', i * 0.35, 0.152, 0, 0.035, 0.035, 3.93);
      }
      box(roof, '#de522c', 0, 0, 1.97, 4.64, 0.23, 0.115);
    }
    box(g, '#cd5027', 0, 5.34, 0, 0.22, 4, 0.22, drum).rotation.x = Math.PI / 2;
    [-2.14, 0, 2.14].forEach((x) => {
      const h = 1.29;
      box(g, '#493527', x, 0.77, 1.568, 1.52, 1.08, 0.045);
      box(g, '#493527', x, h, 1.57, 1.53, 0.045, 1.53, drum).rotation.x = Math.PI / 2;
      for (let i = 0; i < 13; i++) {
        const a = (i / 13 + 1 / 26) * Math.PI;
        box(g, i === 6 ? '#dcb78a' : stone,
          x + 0.858 * Math.cos(a), h + 0.858 * Math.sin(a), 1.65, 0.24, 0.206, 0.36).rotation.z = a;
      }
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          box(g, i % 2 ? '#dcb88a' : stone, x + side * 0.866, 0.36 + 0.27 * i, 1.676, 0.25, 0.262, 0.41);
        }
      }
    });
    const sign = texture(768, 320, (ctx) => {
      ctx.fillStyle = '#281912';
      ctx.font = 'bold 85px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Content Spark', 384, 296);
      ctx.fillStyle = '#c44520';
      ctx.fill(new Path2D('M384 10 Q390 83 467 93 Q390 102 384 176 Q378 102 301 93 Q378 83 384 10'));
    });
    decal(g, sign, 4.4, 1.84, 0, 3.41, 1.586);
  }
  facade();

  const foreground = group(scene);
  let specimen;
  const tree = (x, z, size) => {
    const g = group(z > 3 ? foreground : terrain, x, 0, z);
    g.scale.setScalar(size);
    box(g, '#694f3b', 0, 0.55, 0, 0.155, 1.1, 0.155, drum);
    const foliage = ['#798348', '#999950', '#626835', '#a4a363'];
    for (let i = 0; i < 22; i++) {
      const a = random() * tau;
      const y = random();
      const r = Math.sqrt(random()) * (0.51 - y * 0.29);
      const s = 0.39 + random() * 0.36;
      const leaf = box(g, foliage[Math.floor(random() * 4)], Math.cos(a) * r, 0.77 + y,
        Math.sin(a) * r, s, s * 1.15, s, pebble);
      leaf.rotation.set(random() * 2, a, random());
    }
    return g;
  };
  [[-14.6, 13], [-13.3, 11], [-2, 6.15], [6, 17.4], [13.8, 11.4],
    [14.25, -7], [4.6, -13], [1, -12.8], [16, 0], [-0.3, 18.5]].forEach(([x, z]) => {
    shadow(z > 3 ? foreground : terrain, x, z, 5.2, 3.7, 0.43);
    const center = tree(x, z, 0.9 + random() * 0.4);
    // Keep exactly one centre editable. Build the original first so the seed,
    // neighboring crowns and the contact shadow never change.
    if (pilot && x === -0.3 && z === 18.5) {
      specimen = center;
      specimen.removeFromParent();
      batch(specimen);
    }
    tree(x - 1.22, z + 0.48, 0.62 + random() * 0.38);
    tree(x + 1.14, z - 0.11, 0.54 + random() * 0.87);
  });

  const lamp = (x, z) => {
    const g = group(terrain, x, 0, z);
    box(g, iron, 0, 0.16, 0, 0.43, 0.32, 0.43, drum);
    box(g, iron, 0, 1.04, 0, 0.1, 2.05, 0.1, drum);
    box(g, iron, 0, 2.07, 0, 0.38, 0.1, 0.38);
    box(g, '#ffdd8e', 0, 2.37, 0, 0.33, 0.55, 0.33);
    mesh(g, keep(new THREE.ConeGeometry(0.38, 0.41, 4)), iron, 0, 2.84, 0).rotation.y = Math.PI / 4;
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      box(g, iron, 0.165 * a, 2.37, 0.165 * b, 0.035, 0.52, 0.035);
    }
  };
  lamp(2.68, -5.3);
  lamp(4.56, 1.68);
  const signal = group(foreground, 10.5, 0, 12.4);
  box(signal, iron, 0, 1.25, 0, 0.15, 2.5, 0.15, drum);
  box(signal, iron, 0, 0.25, 0, 0.45, 0.5, 0.45, drum);
  round(signal, '#2a2520', 0, 2.84, 0, 0.64, 1.46, 0.42, 0.17);
  const lamps = [0, 1, 2].map((i) => {
    const bulb = mesh(signal, keep(new THREE.SphereGeometry(0.17, 10, 7)),
      keep(new THREE.MeshBasicMaterial()), 0, 3.24 - i * 0.41, 0.21);
    box(signal, '#615548', 0, 3.43 - i * 0.41, 0.25, 0.48, 0.05, 0.20);
    return bulb.material;
  });
  batch(terrain);
  batch(foreground);
  if (specimen) foreground.add(specimen);

  const houses = branches.map((name, i) => {
    const house = group(scene, [-8.85, 0.77, 12.78][i], 0, [11.9, 2.88, 13.84][i]);
    house.rotation.y = i === 1 ? 0.25 : -0.36;
    const g = group(house);
    const h = i === 2 ? 2.6 : 1.86;
    const roof = ['#936344', '#c2502a', '#664638'][i];
    shadow(house, 0, 0, 5.5, 3.9, 0.48);
    box(g, '#f0d7b1', 0, h / 2, 0, 2.8, h, 1.82);
    box(g, '#875931', 0, 0.59, 0.92, 0.62, 1.18, 0.06);
    box(house, '#ae8154', 0, 0.09, 0, 3.12, 0.18, 2.13);
    for (const side of [-1, 1]) {
      box(house, roof, 0, h + 0.22, side * 0.54, 3.14, 0.16, 1.28).rotation.x = side * 0.42;
      box(g, '#433525', side * 0.86, 0.76, 0.93, 0.58, 0.62, 0.07);
      box(g, '#e8ad60', side * 0.86, 0.76, 0.98, 0.45, 0.49, 0.035);
      box(g, roof, side * 0.86, 0.76, 1, 0.055, 0.49, 0.04);
    }
    if (i === 2) {
      box(g, '#6c4026', 0, 1.86, 0.93, 2.86, 0.21, 0.2);
      box(g, '#3b3432', 0, 2.22, 0.93, 2.38, 0.48, 0.04);
      for (let j = -2; j <= 2; j++) box(g, '#e4c78a', j * 0.46, 2.22, 0.97, 0.37, 0.36, 0.03);
    }
    const plaque = texture(384, 80, (ctx) => {
      ctx.fillStyle = '#382922';
      ctx.fillRect(0, 0, 384, 80);
      ctx.font = 'bold 59px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff5df';
      ctx.fillText(name, 192, 60, 361);
    });
    decal(g, plaque, 2.54, 0.54, 0, 1.415, 1.11);
    batch(g);
    return { house, shell: g, room: workshop(house, i + labels.length, h), center: h / 2 + 0.08 };
  });

  const icons = [
    'M-12 12 C-13 1 -25 0 -25 -16 A25 25 0 1 1 25 -16 C25 0 13 1 12 12Z M-9 22H9 M-5 32H5 M0 11V-6 M-7 -13L0 -6L7 -13',
    'M-24 -38H12L25 -25V31H-24Z M12 -38V-25H25 M-12 -12H13 M-12 0H13 M-12 12H6',
    'M-29 -28H29V28H-29Z M-29 -13H29 M-16 -37V-22 M16 -37V-22 M-16 1H-14 M-1 1H1 M14 1H16 M-16 14H-14 M-1 14H1 M14 14H16',
    'M0 5V-37 M-15 -22L0 -37L15 -22 M-14 -12H-28V29H28V-12H14',
  ];
  function carLabel(i) {
    return texture(512, 320, (ctx) => {
      ctx.translate(256, 114);
      ctx.lineWidth = 4.5;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.fillStyle = ctx.strokeStyle = i < 2 ? '#261e19' : '#fff9ec';
      ctx.scale(1.4, 1.4);
      ctx.stroke(new Path2D(icons[i]));
      ctx.font = 'bold 58px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], 0, 101, 311);
    });
  }
  // Seven physical workspaces. Everything below is scaled in common room units;
  // the buildings and rolling stock have different envelopes in the same scene.
  function workshop(parent, i, height = 2.55) {
    const railcar = i < labels.length;
    const room = group(parent, 0, railcar ? 1.03 : 0.13);
    if (!railcar) room.scale.set(0.7, (height - 0.13) / 2.55, 0.94);
    const rim = paint[i] ?? ['#aa6a45', '#bb4824', '#64412f'][i - 4];
    const wood = '#ad7041';
    const chalk = '#fff3d7';
    const teal = '#357069';
    const red = '#d8451d';
    const ink = '#322724';
    const colors = [brass, teal, red, '#815f44'];
    const block = (...args) => box(room, ...args);
    const disk = (color, x, y, z, diameter, depth) => {
      block(color, x, y, z, diameter, depth, diameter, drum).rotation.x = Math.PI / 2;
    };
    const desk = () => {
      block(wood, 0, 0.8, 0, 3.65, 0.14, 1.23);
      for (const side of [-1, 1]) block('#75442e', side * 1.45, 0.4, 0, 0.13, 0.7, 1);
    };
    block('#966442', 0, 0.05, 0, 4, 0.12, 1.87);
    block(i === 6 ? '#434943' : '#f9deb7', 0, 1.27, -0.88, 3.96, 2.45, 0.12);
    block(rim, 0, 2.48, 0, 4.09, 0.14, 1.93);
    for (const side of [-1, 1]) block(rim, side * 1.94, 1.27, 0, 0.16, 2.46, 1.9);
    if (i === 0) {
      // Brainstorm wall, pinned notes, big filament bulb and a pencil cup.
      desk();
      block('#ab7147', -0.37, 1.6, -0.66, 2.65, 1.38, 0.11);
      for (let j = 0; j < 6; j++) {
        const x = -1.17 + (j % 3) * 0.78;
        const y = j < 3 ? 1.86 : 1.28;
        block([chalk, '#f7bd58', '#e88860'][j % 3], x, y, -0.56, 0.56, 0.44, 0.06).rotation.z = 0.15 - 0.06 * j;
        disk(ink, x, y + 0.15, -0.525, 0.06, 0.05);
      }
      block(teal, -1.3, 1.08, 0.21, 0.43, 0.42, 0.43, drum);
      colors.forEach((color, j) => {
        block(color, -1.42 + j * 0.08, 1.42, 0.2, 0.065, 0.57, 0.065).rotation.z = 0.3 - j * 0.2;
      });
      block(brass, 1.24, 1.02, 0.15, 0.51, 0.29, 0.51, drum);
      block(ink, 1.24, 1.18, 0.15, 0.37, 0.12, 0.37, drum);
      mesh(room, keep(new THREE.SphereGeometry(0.43, 20, 14)),
        keep(new THREE.MeshPhongMaterial({ color: '#ffce65', emissive: '#ff8e1c', emissiveIntensity: 0.68 })),
        1.24, 1.63, 0.15);
    } else if (i === 1) {
      desk();
      // Offset typewriter carriage, letter, keys and return lever.
      round(room, teal, 0, 1.05, 0.07, 2.14, 0.37, 1.03, 0.09);
      block(ink, 0, 1.33, -0.19, 0.26, 2.28, 0.26, drum).rotation.z = Math.PI / 2;
      block(chalk, 0, 1.82, -0.17, 1.45, 0.88, 0.04);
      for (let j = 0; j < 4; j++) {
        block(ink, j === 3 ? -0.2 : 0, 2.07 - 0.15 * j, -0.143, j === 3 ? 0.65 : 1.05, 0.032, 0.02);
      }
      for (let j = 0; j < 24; j++) {
        block(chalk, (j % 8 - 3.5) * 0.22, 1.27 - Math.floor(j / 8) * 0.08,
          0.26 + Math.floor(j / 8) * 0.2, 0.155, 0.065, 0.155, drum).rotation.x = 0.5;
      }
      block(brass, -1.17, 1.43, -0.19, 0.4, 0.06, 0.09);
      colors.forEach((color, j) => block(color, 1.25 + j * 0.13, 1.19, 0, 0.12, 0.65 + (j % 2) * 0.13, 0.54));
    } else if (i === 2) {
      // Raised appointment tiles and a wall clock, not dates or statistics.
      block(chalk, -0.51, 1.29, -0.57, 2.41, 1.82, 0.3);
      block(red, -0.51, 2.01, -0.36, 2.45, 0.36, 0.16);
      for (let j = 0; j < 21; j++) {
        block(j === 11 ? red : '#d8b484', -1.47 + j % 7 * 0.32, 1.52 - Math.floor(j / 7) * 0.41,
          -0.35, 0.258, 0.294, 0.1);
      }
      for (let j = 0; j < 5; j++) block(ink, -1.42 + j * 0.45, 2.18, -0.27, 0.075, 0.3, 0.075, drum);
      disk(teal, 1.28, 1.53, -0.51, 1, 0.36);
      disk(chalk, 1.28, 1.53, -0.29, 0.84, 0.09);
      block(ink, 1.28, 1.67, -0.23, 0.045, 0.32, 0.04);
      block(ink, 1.38, 1.47, -0.22, 0.24, 0.04, 0.05).rotation.z = -0.48;
    } else if (i === 3) {
      // Parcel dispatch belt, alternating metal rollers and taped parcels.
      block(ink, 0, 0.52, 0.1, 3.7, 0.36, 1.1);
      for (let j = 0; j < 12; j++) disk('#c7aa86', -1.65 + 0.3 * j, 0.73, 0.09, 0.26, 1.16);
      [0.66, 1.1, 0.88].forEach((size, j) => {
        const x = -1.18 + j * 1.19;
        block('#d99151', x, 0.862 + size / 2, 0.08, size, size, 0.82);
        block(chalk, x, 0.862 + size / 2, 0.08, 0.13, size + 0.02, 0.84);
        block(j === 1 ? red : teal, x - size * 0.25, 0.82 + size * 0.76, 0.51, size * 0.24, 0.15, 0.03);
      });
    } else if (i === 4) {
      // A template cutting table and three physical layout boards.
      desk();
      [teal, red, '#d49936'].forEach((color, j) => {
        const x = (j - 1) * 1.12;
        block(chalk, x, 1.63, -0.61, 0.96, 1.23, 0.12);
        block(color, x, 1.92 - 0.28 * j, -0.53, 0.78, 0.43, 0.07);
        for (let n = 0; n < 2; n++) {
          block(ink, x, (j === 2 || (j === 1 && n === 0) ? 2.04 : 1.33) - 0.12 * n, -0.5, 0.65, 0.04, 0.03);
        }
        block(color, -0.84, 0.91 + 0.082 * j, 0.22, 1.48, 0.072, 0.78).rotation.y = 0.17 * j;
        block(color, 0.65 + 0.39 * j, 1.15, 0.15, 0.29, 0.56, 0.29, drum);
      });
    } else if (i === 5) {
      // Archive shelves with raised brass pulls, labels and a drawer left open.
      block('#724729', 0, 1.17, -0.25, 3.61, 2.1, 1.04);
      for (let j = 0; j < 9; j++) {
        const x = (j % 3 - 1) * 1.15;
        const y = 1.83 - Math.floor(j / 3) * 0.66;
        const z = j === 4 ? 0.86 : 0.31;
        block(j % 2 ? '#a56839' : '#be8652', x, y, z - 0.26, 1.08, 0.59, 0.61);
        block(chalk, x, y + 0.083, z + 0.06, 0.56, 0.15, 0.025);
        block(brass, x, y - 0.12, z + 0.11, 0.39, 0.07, 0.12);
      }
      colors.forEach((color, j) => block(color, 0, 1.44, 0.34 + j * 0.14, 0.92, 0.29, 0.06));
    } else {
      // Signal cabin: semaphore lamps above an analogue switchboard.
      desk();
      block(ink, 0, 1.82, -0.46, 3.51, 0.87, 0.48);
      ['#ef6035', '#f7be39', '#62ba8b'].forEach((color, j) => {
        const x = (j - 1) * 1.05;
        disk(brass, x, 1.82, -0.19, 0.68, 0.14);
        disk(color, x, 1.82, -0.09, 0.55, 0.13);
        block(ink, x, 0.94, 0.22, 0.76, 0.16, 0.57);
        for (const side of [-1, 1]) {
          block(brass, x + side * 0.18, 1.19, 0.31, 0.065, 0.48, 0.065, drum).rotation.x = side * 0.52;
          block(color, x + side * 0.18, 1.4, 0.31 + side * 0.12, 0.16, 0.17, 0.16, drum);
        }
      });
    }
    batch(room);
    return room;
  }

  const cars = labels.map((_, i) => {
    const car = group(scene);
    const base = group(car);
    shadow(base, 0, 0.19, 6.4, 3.88, 0.58);
    box(base, iron, 0, 0.93, 0, 4.26, 0.26, 1.9);
    box(base, '#5b4740', 0, 0.78, 0, 4.74, 0.14, 0.4);
    const wheels = [];
    for (const side of [-1, 1]) {
      for (const axle of [-1.32, 1.32]) {
        box(base, iron, axle, 0.59, side * 0.73, 0.73, 0.26, 0.73, drum).rotation.x = Math.PI / 2;
        box(base, '#544943', axle, 0.59, side * 0.88, 0.51, 0.08, 0.51, drum).rotation.x = Math.PI / 2;
        box(base, brass, axle, 0.59, side * 0.92, 0.18, 0.076, 0.18, drum).rotation.x = Math.PI / 2;
        if (side === 1) {
          const disk = group(car, axle, 0.59, 0.93);
          box(disk, '#968471', 0, 0.16, 0, 0.1, 0.14, 0.06);
          wheels.push(disk);
        }
      }
      box(base, '#4a423b', side * 2.06, 1.2, 0, 0.07, 0.2, 1.89);
    }
    if (i === 3) {
      box(base, '#932b14', 2.14, 1.62, 0, 0.35, 1.16, 1.69);
      box(base, brass, 2.34, 1.78, 0, 0.5, 0.19, 0.5, drum).rotation.z = Math.PI / 2;
      box(base, '#fff0a1', 2.45, 1.78, 0, 0.37, 0.06, 0.37, drum).rotation.z = Math.PI / 2;
    }
    batch(base);
    const shell = group(car, 0, 1.03, 0);
    round(shell, paint[i], 0, 1.29, 0, 4.09, 2.58, 1.93, 0.23);
    decal(shell, carLabel(i), 3.89, 2.43, 0, 1.31, 0.978);
    for (const side of [-1, 1]) {
      box(shell, '#ac8060', side * 2.046, 1.29, 0, 0.02, 0.042, 1.58);
    }
    const roofLight = box(shell, brass, 0, 2.595, 0, 0.85, 0.05, 0.21);
    return { car, shell, wheels, roofLight, room: workshop(car, i) };
  });

  return {
    cars,
    houses,
    foreground,
    specimen,
    lamps,
    place(distance) {
      cars.forEach(({ car, wheels }, index) => {
        const u = (start + 4.68 * index + distance) / trackLength;
        track.getPointAt(u, car.position);
        const heading = track.getTangentAt(u);
        car.rotation.y = Math.atan2(-heading.z, heading.x);
        wheels.forEach((wheel) => { wheel.rotation.z = -distance / 0.365; });
      });
    },
    dispose() { assets.forEach((asset) => asset.dispose()); },
  };
}

function mount(canvas, buttons, initial, ready, treeLink, reportTree) {
  const light = Boolean(navigator.connection?.saveData);
  const context = railContext(canvas, light);
  if (!context) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const distance = 100;
  const camera = new THREE.OrthographicCamera(-15, 15, 10, -10, 1, 230);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(paper);
  scene.fog = new THREE.Fog(paper, distance + 1, distance + 25);
  const key = new THREE.DirectionalLight('#fff4e8', 2.05);
  key.position.set(-13, 24, 10);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(1024);
  Object.assign(key.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, far: 68 });
  key.shadow.normalBias = 0.025;
  key.shadow.bias = -0.0003;
  scene.add(key, new THREE.HemisphereLight('#fffdf9', '#e3c9ae', 1.85));
  const set = makeSet(scene, initial.tree);
  let props = initial;
  let width, height, frame, resolution, last = 0;
  let travel = clamp(initial.progress, 0, 1);
  let orbit = initial.orbit ?? 0;
  let switching = false;
  let selected = initial.focusStop ?? 0;
  let focus = initial.focusStop == null ? 0 : 1;
  let wasReady = false;
  let disposed = false;
  const request = () => { if (!disposed && !frame) frame = requestAnimationFrame(draw); };
  const pilot = set.specimen && tracksidePilot(set.specimen, request, state => {
    canvas.dataset.railTree = state;
    reportTree(state);
  });
  function draw(time) {
    frame = 0;
    // React can detach the hit targets before passive cleanup cancels this frame.
    if (disposed || canvas.isConnected === false || !width || !height || context.isContextLost()) return;
    const elapsed = time - last;
    const dt = clamp(elapsed, 1, 48);
    last = time;
    const { activeStop, focusStop, reducedMotion } = props;
    const progress = clamp(props.progress, 0, 1);
    const requestedOrbit = clamp(props.orbit ?? 0, -1, 1);
    orbit = mix(orbit, requestedOrbit, reducedMotion ? 1 : 1 - Math.exp(-dt / 58));
    if (Math.abs(orbit - requestedOrbit) < 0.001) orbit = requestedOrbit;

    // When switching rooms, lift the camera off the old subject first so it
    // never teleports directly through a neighbouring carriage or house.
    const target = focusStop == null ? 0 : 1;
    if (reducedMotion) {
      selected = focusStop ?? selected;
      focus = target;
      switching = false;
    } else if (target && selected !== focusStop && focus > 0) {
      switching = true;
      focus = Math.max(0, focus - dt / 280);
    } else {
      selected = focusStop ?? selected;
      focus = clamp(focus + Math.sign(target - focus) * dt / (switching ? 440 : 820), 0, 1);
      if (focus === target) switching = false;
    }
    travel = mix(travel, progress, reducedMotion ? 1 : 1 - Math.exp(-dt / 88));
    if (Math.abs(travel - progress) < 0.0008) travel = progress;
    set.place(3.65 * travel);
    set.lamps.forEach((mat, i) => mat.color.set(i === Math.round(clamp(activeStop, 0, 3) * 2 / 3)
      ? ['#ff3920', '#fcb529', '#53ba60'][i] : '#392b22'));
    const k = smooth(focus);
    const mobile = width < 900;
    const branch = set.houses[selected - labels.length];
    set.houses[0].house.position.set(mobile ? -4 : -8.85, 0, mobile ? 4.8 : 11.9);
    set.houses[2].house.position.x = mobile ? 11.75 : 12.78;
    const subject = branch?.house ?? set.cars[selected].car;
    // The same ground fills the viewport behind both navigation and controls.
    // Reserve vertical space on wide screens instead of cropping the front rail.
    const aspect = width / height;
    const landscape = Math.max(mobile ? 22.6 : 30, 22.6 * aspect);
    // The phone's tool pane starts at 30% of the stage. Fit the whole cutaway
    // between that edge and the Back button, allowing for the higher tower roof.
    const size = branch ? (selected === 6 ? 0.91 : 0.77) : 1;
    const mobileHeight = branch ? (selected === 6 ? 16.8 : 13.5) : 15.35;
    const closeup = mobile
      ? Math.max(5.75 * size, mobileHeight * aspect)
      : Math.max(9.3, 5.6 * aspect) * size;
    const span = mix(landscape - travel * 0.65, closeup, k);
    const vSpan = span * height / width;
    const yaw = mix(0.02 * travel, subject.rotation.y + orbit * Math.PI / 10, k);
    const tilt = mix(0.576 - 0.05 * travel, branch ? 0.18 : 0.21, k);
    scene.fog.far = distance + Math.max(25, 1.42 * vSpan);
    const aim = vec((mobile ? 2.8 : -0.11 * (landscape - 30)) + 1.9 * travel,
      (vSpan * 0.13 - 3.35) / Math.cos(tilt), -1.25 * travel);
    aim.lerp(subject.position.clone().add(vec(0, branch?.center ?? 2.29, 0)), k);
    if (!mobile) {
      aim.addScaledVector(vec(Math.cos(yaw), 0, -Math.sin(yaw)), span * 0.2 * k);
    }
    aim.y += (mobile ? -0.318 * vSpan + (branch ? 0.14 : 0) : 0.017 * vSpan) * k;
    camera.position.copy(aim).addScaledVector(vec(
      Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)), distance);
    camera.lookAt(aim);
    Object.assign(camera, { left: -span / 2, right: span / 2, top: vSpan / 2, bottom: -vSpan / 2 });
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    set.foreground.visible = focus < 0.66;
    const cutaway = smooth((focus - 0.44) / 0.36);
    set.houses.forEach(({ house, shell, room }, i) => {
      const cut = i + labels.length === selected ? cutaway : 0;
      house.visible = focus < 0.66 || house === subject;
      shell.scale.y = Math.max(0.001, 1 - cut);
      shell.visible = cut < 1;
      room.visible = cut > 0;
      const p = house.localToWorld(vec(0, 1.23, 0.37)).project(camera);
      const button = buttons[labels.length + i];
      if (!button) return;
      button.style.left = (1 + p.x) * 50 + '%';
      button.style.top = (1 - p.y) * 50 + '%';
      button.style.width = 3.15 * width / span + 'px';
      button.style.height = 2.36 * width / span + 'px';
    });
    set.cars.forEach(({ car: wagon, shell, room, roofLight }, i) => {
      const cut = i === selected ? cutaway : 0;
      // The tracks in front of the two low sidings would obscure their rooms.
      wagon.visible = focus < 0.66 || !branch || selected === 6;
      shell.scale.y = Math.max(0.001, 1 - cut);
      shell.visible = cut < 1;
      room.visible = cut > 0;
      roofLight.visible = activeStop === i;
      const p = wagon.localToWorld(vec(0, 2.28, 0.47)).project(camera);
      const button = buttons[i];
      if (!button) return;
      button.style.left = (1 + p.x) * 50 + '%';
      button.style.top = (1 - p.y) * 50 + '%';
      button.style.width = 4.04 * width / span + 'px';
      button.style.height = 3.08 * width / span + 'px';
      button.style.transform = `translate(-50%,-50%) rotate(${-Math.atan(Math.tan(wagon.rotation.y - yaw) * Math.sin(tilt))}rad)`;
    });
    const moving = focus !== target || travel !== progress || orbit !== requestedOrbit;
    const ratio = resolution(moving, elapsed);
    if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio);
    renderer.render(scene, camera);
    if (!wasReady) { wasReady = true; ready(true); }
    if (pilot && focusStop == null && focus === 0) {
      const p = set.specimen.position.clone();
      p.y = 1.1;
      p.project(camera);
      if (treeLink.current) {
        const link = treeLink.current;
        link.style.left = (1 + p.x) * 50 + '%';
        link.style.top = (1 - p.y) * 50 + '%';
        link.style.width = 1.36 * width / span + 'px';
        link.style.height = 2.16 * width / span + 'px';
      }
      pilot.select(props.tree);
    }
    if (moving) request();
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    resolution = rideResolution(width, height, window.devicePixelRatio, light);
    renderer.setPixelRatio(resolution(false));
    renderer.setSize(width, height, false);
    request();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const lost = () => { wasReady = false; ready(false); };
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', request);
  resize();
  return {
    update(next) { props = next; request(); },
    dispose() {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', request);
      pilot?.dispose();
      key.shadow.dispose();
      set.dispose();
      renderer.dispose();
    },
  };
}

export default function RailwayScene({
  progress = 0, activeStop = 0, focusStop = null, orbit = 0, reducedMotion = false, onSelectStop, onSelectBranch,
}) {
  const canvas = useRef(null);
  const buttons = useRef([]);
  const engine = useRef(null);
  const treeLink = useRef(null);
  const { pathname, search, hash } = useLocation();
  const tree = railChoice(pathname, search, navigator);
  const [treeState, reportTree] = useState('off');
  const initial = useRef({ progress, activeStop, focusStop, orbit, reducedMotion, tree });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      engine.current = mount(canvas.current, buttons.current, initial.current, setReady, treeLink, reportTree);
    } catch {
      setReady(false);
    }
    return () => engine.current?.dispose();
  }, []);
  useEffect(() => {
    engine.current?.update({ progress, activeStop, focusStop, orbit, reducedMotion, tree });
  }, [progress, activeStop, focusStop, orbit, reducedMotion, tree]);
  return (
    <div className="rail-model">
      {!ready && <RailwayFallback {...{ progress, activeStop, focusStop, orbit, reducedMotion, onSelectStop, onSelectBranch }} />}
      <canvas ref={canvas} style={{ visibility: ready ? 'visible' : 'hidden' }} aria-hidden="true" />
      {tree && focusStop == null && (
        <Link ref={treeLink} hidden={!ready} replace className="rail-model__hit rail-model__branch rail-model__specimen"
          to={{ pathname, search: nextRailTree(search, tree), hash }}
          aria-label={'Trackside tree: ' + (treeState === 'off' ? 'original' : treeState) +
            '. ' + ({ off: 'Show spruce', spruce: 'Show pine', pine: 'Restore original' })[tree]}
          title="Compare trackside trees" data-credits="/rail/rail-tree-license.txt">
          <span aria-hidden="true">↻</span>
        </Link>
      )}
      {labels.map((label, i) => (
        <button key={label} ref={(node) => { buttons.current[i] = node; }} type="button"
          className="rail-model__hit" hidden={!ready || focusStop != null}
          aria-label={`Open ${label} carriage`} onClick={() => onSelectStop?.(i)} />
      ))}
      {branches.map((name, i) => (
        <button key={name} ref={(node) => { buttons.current[labels.length + i] = node; }}
          type="button" title={name} className="rail-model__hit rail-model__branch"
          hidden={!ready || focusStop != null || (!onSelectBranch && !onSelectStop)}
          aria-label={`Open ${name}`} onClick={() => onSelectBranch ? onSelectBranch(i) : onSelectStop?.(i + labels.length)} />
      ))}
    </div>
  );
}
