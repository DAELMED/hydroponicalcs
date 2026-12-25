/* Hydroponicalcs DAELMED — dependency-free QR Code generator (Model 2, byte mode, ECC L/M)
 * Pure JavaScript UMD: browser (window.HCQR) + Node (module.exports).
 * Supports versions 1..20 (up to 858 bytes at ECC L) and UTF-8 payloads.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HCQR = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const ECL_FORMAT = { L: 1, M: 0, Q: 3, H: 2 };
  const ECC_CODEWORDS_PER_BLOCK = {
    L: [0,7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28],
    M: [0,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26]
  };
  const NUM_BLOCKS = {
    L: [0,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8],
    M: [0,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16]
  };
  const MAX_VERSION = 20;

  function utf8Bytes(text) {
    const str = String(text);
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        const d = str.charCodeAt(++i);
        c = 0x10000 + ((c & 0x3ff) << 10) + (d & 0x3ff);
        out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return new Uint8Array(out);
  }

  function getNumRawDataModules(ver) {
    let result = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      const numAlign = Math.floor(ver / 7) + 2;
      result -= (25 * numAlign - 10) * numAlign - 55;
      if (ver >= 7) result -= 36;
    }
    return result;
  }

  function getNumDataCodewords(ver, ecl) {
    return Math.floor(getNumRawDataModules(ver) / 8) - ECC_CODEWORDS_PER_BLOCK[ecl][ver] * NUM_BLOCKS[ecl][ver];
  }

  function getAlignmentPositions(ver) {
    if (ver === 1) return [];
    const numAlign = Math.floor(ver / 7) + 2;
    const step = (ver === 32) ? 26 : Math.ceil((ver * 4 + 4) / (numAlign * 2 - 2)) * 2;
    const result = [6];
    for (let pos = ver * 4 + 10; result.length < numAlign; pos -= step) result.splice(1, 0, pos);
    return result;
  }

  function gfMultiply(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 0xff;
  }

  function rsDivisor(degree) {
    const result = new Uint8Array(degree);
    result[degree - 1] = 1;
    let root = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < degree; j++) {
        result[j] = gfMultiply(result[j], root);
        if (j + 1 < degree) result[j] ^= result[j + 1];
      }
      root = gfMultiply(root, 0x02);
    }
    return result;
  }

  function rsCompute(data, divisor) {
    const result = new Uint8Array(divisor.length);
    for (const b of data) {
      const factor = b ^ result[0];
      result.copyWithin(0, 1);
      result[result.length - 1] = 0;
      for (let i = 0; i < divisor.length; i++) result[i] ^= gfMultiply(divisor[i], factor);
    }
    return result;
  }

  function appendBits(val, len, bb) {
    for (let i = len - 1; i >= 0; i--) bb.push((val >>> i) & 1);
  }

  function makeCodewords(bytes, ver, ecl) {
    const bb = [];
    appendBits(0b0100, 4, bb); // byte mode
    appendBits(bytes.length, ver <= 9 ? 8 : 16, bb);
    for (const b of bytes) appendBits(b, 8, bb);
    const capacityBits = getNumDataCodewords(ver, ecl) * 8;
    appendBits(0, Math.min(4, capacityBits - bb.length), bb); // terminator
    while (bb.length % 8 !== 0) bb.push(0);
    const dataLen = bb.length / 8;
    const result = new Uint8Array(capacityBits / 8);
    for (let i = 0; i < dataLen; i++) {
      let v = 0;
      for (let j = 0; j < 8; j++) v = (v << 1) | (bb[i * 8 + j] || 0);
      result[i] = v;
    }
    for (let i = dataLen, pad = 0xec; i < result.length; i++, pad = pad === 0xec ? 0x11 : 0xec) result[i] = pad;
    return result;
  }

  function interleave(data, ver, ecl) {
    const numBlocks = NUM_BLOCKS[ecl][ver];
    const blockEccLen = ECC_CODEWORDS_PER_BLOCK[ecl][ver];
    const rawCodewords = Math.floor(getNumRawDataModules(ver) / 8);
    const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
    const shortBlockLen = Math.floor(rawCodewords / numBlocks);
    const divisor = rsDivisor(blockEccLen);
    const blocks = [];
    let offset = 0;
    for (let i = 0; i < numBlocks; i++) {
      const dataLen = shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1);
      const dat = data.subarray(offset, offset + dataLen);
      offset += dataLen;
      blocks.push({ dat, ecc: rsCompute(dat, divisor) });
    }
    const result = new Uint8Array(rawCodewords);
    let k = 0;
    for (let i = 0; i <= shortBlockLen - blockEccLen; i++) {
      for (let j = 0; j < numBlocks; j++) {
        if (i < blocks[j].dat.length) result[k++] = blocks[j].dat[i];
      }
    }
    for (let i = 0; i < blockEccLen; i++) {
      for (let j = 0; j < numBlocks; j++) result[k++] = blocks[j].ecc[i];
    }
    return result;
  }

  function maskCondition(mask, x, y) {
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

  function penaltyScore(modules, size) {
    let result = 0;
    for (let i = 0; i < size; i++) {
      let runColor = -1, runLen = 0;
      for (let j = 0; j < size; j++) {
        const c = modules[i * size + j];
        if (c === runColor) { runLen++; if (runLen === 5) result += 3; else if (runLen > 5) result++; }
        else { runColor = c; runLen = 1; }
      }
      runColor = -1; runLen = 0;
      for (let j = 0; j < size; j++) {
        const c = modules[j * size + i];
        if (c === runColor) { runLen++; if (runLen === 5) result += 3; else if (runLen > 5) result++; }
        else { runColor = c; runLen = 1; }
      }
    }
    for (let y = 0; y < size - 1; y++) {
      for (let x = 0; x < size - 1; x++) {
        const c = modules[y * size + x];
        if (c === modules[y * size + x + 1] && c === modules[(y + 1) * size + x] && c === modules[(y + 1) * size + x + 1]) result += 3;
      }
    }
    const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x <= size - 11; x++) {
        let m1 = true, m2 = true;
        for (let k = 0; k < 11; k++) {
          const c = modules[y * size + x + k];
          if (c !== p1[k]) m1 = false;
          if (c !== p2[k]) m2 = false;
        }
        if (m1 || m2) result += 40;
      }
    }
    for (let x = 0; x < size; x++) {
      for (let y = 0; y <= size - 11; y++) {
        let m1 = true, m2 = true;
        for (let k = 0; k < 11; k++) {
          const c = modules[(y + k) * size + x];
          if (c !== p1[k]) m1 = false;
          if (c !== p2[k]) m2 = false;
        }
        if (m1 || m2) result += 40;
      }
    }
    let dark = 0;
    for (const c of modules) dark += c;
    const total = size * size;
    result += Math.floor(Math.abs(dark * 20 - total * 10) / total) * 10;
    return result;
  }

  function encode(text, opts = {}) {
    const ecl = ECL_FORMAT[(opts.ecl || 'L').toUpperCase()] !== undefined ? (opts.ecl || 'L').toUpperCase() : 'L';
    if (!(ecl in ECL_FORMAT)) throw new Error('Unsupported ECC level');
    const bytes = utf8Bytes(text);
    let ver = 0;
    for (let v = 1; v <= MAX_VERSION; v++) {
      const capacity = getNumDataCodewords(v, ecl) * 8 - 4 - (v <= 9 ? 8 : 16);
      if (bytes.length * 8 <= capacity) { ver = v; break; }
    }
    if (!ver) throw new Error('Payload too large for QR version 20');
    const size = ver * 4 + 17;
    const modules = new Uint8Array(size * size);
    const isFunction = new Uint8Array(size * size);
    const setFunction = (x, y, dark) => {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      modules[y * size + x] = dark ? 1 : 0;
      isFunction[y * size + x] = 1;
    };

    // Finder patterns + separators
    const drawFinder = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const dist = Math.max(Math.abs(dx), Math.abs(dy));
          setFunction(cx + dx, cy + dy, dist !== 2 && dist !== 4);
        }
      }
    };
    drawFinder(3, 3);
    drawFinder(size - 4, 3);
    drawFinder(3, size - 4);

    // Alignment patterns
    const align = getAlignmentPositions(ver);
    for (let i = 0; i < align.length; i++) {
      for (let j = 0; j < align.length; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === align.length - 1) || (i === align.length - 1 && j === 0)) continue;
        const cx = align[i], cy = align[j];
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            setFunction(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setFunction(i, 6, i % 2 === 0);
      setFunction(6, i, i % 2 === 0);
    }

    const drawFormatBits = (mask, target = modules) => {
      const data = (ECL_FORMAT[ecl] << 3) | mask;
      let rem = data;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const bits = ((data << 10) | rem) ^ 0x5412;
      const put = (x, y, dark) => { if (x >= 0 && y >= 0 && x < size && y < size) target[y * size + x] = dark ? 1 : 0; };
      for (let i = 0; i <= 5; i++) put(8, i, ((bits >>> i) & 1) === 1);
      put(8, 7, ((bits >>> 6) & 1) === 1);
      put(8, 8, ((bits >>> 7) & 1) === 1);
      put(7, 8, ((bits >>> 8) & 1) === 1);
      for (let i = 9; i < 15; i++) put(14 - i, 8, ((bits >>> i) & 1) === 1);
      for (let i = 0; i < 8; i++) put(size - 1 - i, 8, ((bits >>> i) & 1) === 1);
      for (let i = 8; i < 15; i++) put(8, size - 15 + i, ((bits >>> i) & 1) === 1);
      put(8, size - 8, true); // dark module
    };

    // Version information (version >= 7)
    if (ver >= 7) {
      let rem = ver;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const bits = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = ((bits >>> i) & 1) === 1;
        const a = size - 11 + (i % 3), b = Math.floor(i / 3);
        setFunction(a, b, bit);
        setFunction(b, a, bit);
      }
    }

    // Reserve format areas before placing codewords
    const reserve = (x, y) => setFunction(x, y, false);
    for (let i = 0; i <= 5; i++) reserve(8, i);
    reserve(8, 7); reserve(8, 8); reserve(7, 8);
    for (let i = 9; i < 15; i++) reserve(14 - i, 8);
    for (let i = 0; i < 8; i++) reserve(size - 1 - i, 8);
    for (let i = 8; i < 15; i++) reserve(8, size - 15 + i);
    reserve(8, size - 8);
    drawFormatBits(0);

    const all = interleave(makeCodewords(bytes, ver, ecl), ver, ecl);
    let k = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      const upward = ((right + 1) & 2) === 0;
      for (let vert = 0; vert < size; vert++) {
        const y = upward ? size - 1 - vert : vert;
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          if (!isFunction[y * size + x]) {
            let dark = false;
            if (k < all.length * 8) dark = ((all[k >>> 3] >>> (7 - (k & 7))) & 1) === 1;
            modules[y * size + x] = dark ? 1 : 0;
            k++;
          }
        }
      }
    }

    // Select best mask from the unmasked base matrix
    const base = modules.slice();
    let bestMask = 0, bestScore = Infinity, bestModules = null;
    for (let mask = 0; mask < 8; mask++) {
      const trial = base.slice();
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (!isFunction[y * size + x] && maskCondition(mask, x, y)) trial[y * size + x] ^= 1;
        }
      }
      drawFormatBits(mask, trial);
      const score = penaltyScore(trial, size);
      if (score < bestScore) { bestScore = score; bestMask = mask; bestModules = trial; }
    }
    modules.set(bestModules || base);
    drawFormatBits(bestMask);
    return { version: ver, size, ecl, mask: bestMask, modules };
  }

  function toSvg(qr, opts = {}) {
    const margin = opts.margin == null ? 4 : opts.margin;
    const dark = opts.dark || '#0d1520';
    const light = opts.light || '#ffffff';
    const dim = qr.size + margin * 2;
    let path = '';
    for (let y = 0; y < qr.size; y++) {
      for (let x = 0; x < qr.size; x++) {
        if (qr.modules[y * qr.size + x]) path += `M${x + margin} ${y + margin}h1v1h-1z`;
      }
    }
    return `<svg class="${opts.className || 'hc-qr-svg'}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="${dim * 4}" height="${dim * 4}" role="img" aria-label="QR code / رمز QR"><rect width="${dim}" height="${dim}" fill="${light}"/><path d="${path}" fill="${dark}"/></svg>`;
  }

  return { encode, toSvg, getNumDataCodewords, MAX_VERSION };
});
