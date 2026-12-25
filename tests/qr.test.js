'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const QR = require('../assets/qr.js');

const ECC = {
  L: [0,7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28],
  M: [0,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26]
};
const BLOCKS = {
  L: [0,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8],
  M: [0,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16]
};

function gfMul(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z & 0xff;
}

function functionMask(ver, size) {
  const f = new Uint8Array(size * size);
  const set = (x, y) => { if (x >= 0 && y >= 0 && x < size && y < size) f[y * size + x] = 1; };
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) set(cx + dx, cy + dy);
  }
  if (ver >= 2) {
    const numAlign = Math.floor(ver / 7) + 2;
    const step = Math.ceil((ver * 4 + 4) / (numAlign * 2 - 2)) * 2;
    const pos = [6];
    for (let p = ver * 4 + 10; pos.length < numAlign; p -= step) pos.splice(1, 0, p);
    for (let i = 0; i < pos.length; i++) for (let j = 0; j < pos.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === pos.length - 1) || (i === pos.length - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(pos[i] + dx, pos[j] + dy);
    }
  }
  for (let i = 0; i < size; i++) { set(i, 6); set(6, i); }
  for (let i = 0; i <= 5; i++) set(8, i);
  for (const [x, y] of [[8,7],[8,8],[7,8],[8,size-8]]) set(x, y);
  for (let i = 9; i < 15; i++) set(14 - i, 8);
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8);
  for (let i = 8; i < 15; i++) set(8, size - 15 + i);
  if (ver >= 7) {
    for (let i = 0; i < 18; i++) {
      const a = size - 11 + (i % 3), b = Math.floor(i / 3);
      set(a, b); set(b, a);
    }
  }
  return f;
}

function maskAt(mask, x, y) {
  switch (mask) {
    case 0: return (x + y) % 2 === 0;
    case 1: return y % 2 === 0;
    case 2: return x % 3 === 0;
    case 3: return (x + y) % 3 === 0;
    case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
    case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
    case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
    case 7: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
    default: return false;
  }
}

/* Independent decoder: validates format bits, Reed-Solomon syndromes and payload */
function decode(qr) {
  const { version: ver, size, modules, ecl, mask } = qr;
  // Format info bits from top-left copy
  const coords = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
  let bits = 0;
  for (let i = 0; i < 15; i++) bits |= modules[coords[i][1] * size + coords[i][0]] << i;
  const format = bits ^ 0x5412;
  const data = format >>> 10;
  assert.equal((data >>> 3), { L: 1, M: 0 }[ecl], 'format ECC bits');
  assert.equal(data & 7, mask, 'format mask bits');

  const f = functionMask(ver, size);
  const codewords = [];
  let k = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let vert = 0; vert < size; vert++) {
      const y = upward ? size - 1 - vert : vert;
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        if (!f[y * size + x]) {
          const isDark = modules[y * size + x] ^ (maskAt(mask, x, y) ? 1 : 0);
          codewords.push(isDark);
          k++;
        }
      }
    }
  }
  const raw = new Uint8Array(Math.floor(codewords.length / 8));
  for (let i = 0; i < raw.length; i++) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | codewords[i * 8 + j];
    raw[i] = v;
  }

  const numBlocks = BLOCKS[ecl][ver];
  const eccLen = ECC[ecl][ver];
  const numShortBlocks = numBlocks - (raw.length % numBlocks);
  const shortLen = Math.floor(raw.length / numBlocks);
  const blocks = [];
  let idx = 0;
  for (let b = 0; b < numBlocks; b++) blocks.push({ dat: [], ecc: [], len: shortLen - eccLen + (b < numShortBlocks ? 0 : 1) });
  for (let i = 0; i <= shortLen - eccLen; i++) {
    for (let b = 0; b < numBlocks; b++) if (i < blocks[b].len) blocks[b].dat.push(raw[idx++]);
  }
  for (let i = 0; i < eccLen; i++) for (let b = 0; b < numBlocks; b++) blocks[b].ecc.push(raw[idx++]);
  assert.equal(idx, raw.length, 'all codewords consumed');

  // RS syndrome at alpha^0 .. alpha^(eccLen-1) must be zero
  for (const blk of blocks) {
    for (let rootExp = 0; rootExp < eccLen; rootExp++) {
      let alpha = 1;
      for (let i = 0; i < rootExp; i++) alpha = gfMul(alpha, 2);
      let sum = 0;
      for (const c of [...blk.dat, ...blk.ecc]) sum = gfMul(sum, alpha) ^ c;
      assert.equal(sum, 0, `RS syndrome root ${rootExp} ver=${ver} ecl=${ecl} mask=${mask}`);
    }
  }

  const dataBytes = new Uint8Array(blocks.reduce((n, b) => n + b.dat.length, 0));
  let pos = 0;
  for (const blk of blocks) for (const c of blk.dat) dataBytes[pos++] = c;
  const readBits = (pos, n) => {
    let v = 0;
    for (let b = 0; b < n; b++) v = (v << 1) | ((dataBytes[(pos + b) >>> 3] >>> (7 - ((pos + b) & 7))) & 1);
    return v;
  };
  assert.equal(readBits(0, 4), 4, 'byte mode indicator');
  const len = readBits(4, ver <= 9 ? 8 : 16);
  const start = 4 + (ver <= 9 ? 8 : 16);
  const out = [];
  for (let i = 0; i < len; i++) out.push(readBits(start + i * 8, 8));
  return Buffer.from(out).toString('utf8');
}

test('QR round-trip for short, Arabic and long share URLs (ECC L and M)', () => {
  const samples = [
    'https://app.daelmed.ma/',
    'Hydroponicalcs DAELMED® — المغرب',
    'https://app.daelmed.ma/?lang=ar&tab=sheet&unit=eu&theme=dark&s=' + 'A'.repeat(120),
    'https://app.daelmed.ma/?lang=fr&tab=circuit&unit=us&theme=light&s=' + 'B'.repeat(360)
  ];
  for (const ecl of ['L', 'M']) {
    for (const text of samples) {
      const qr = QR.encode(text, { ecl });
      assert.ok(qr.version >= 1 && qr.version <= QR.MAX_VERSION);
      assert.equal(qr.modules.length, qr.size * qr.size);
      assert.equal(decode(qr), text, `round-trip ${ecl} v${qr.version}`);
    }
  }
});

test('QR toSvg produces valid CSP-safe SVG markup', () => {
  const qr = QR.encode('DAELMED');
  const svg = QR.toSvg(qr);
  assert.match(svg, /^<svg class="hc-qr-svg" xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /viewBox="0 0 \d+ \d+"/);
  assert.match(svg, /<path d="M[0-9]+ [0-9]+h1v1h-1z/);
  assert.doesNotMatch(svg, /style=|on[a-z]+=|javascript:/i);
});

test('QR rejects oversized payloads', () => {
  assert.throws(() => QR.encode('x'.repeat(2000)), /too large/i);
});
