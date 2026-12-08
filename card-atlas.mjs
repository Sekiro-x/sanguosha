// Extract the official client's card.png with Node alone. Run outside the game event loop.
import {createHash, randomUUID} from 'node:crypto';
import {mkdir, readFile, rename, rm, stat, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {workerData} from 'node:worker_threads';
import {deflateSync, inflateSync} from 'node:zlib';
import {clientAtlas} from './card-image-sources.mjs';

const signature = Buffer.from('89504e470d0a1a0a','hex');
const bytesPerPixel = 4;

// PNG row filter 4 predicts each channel from its three preceding neighbours.
function paeth(left,above,corner) {
  const estimate = left + above - corner;
  const dl = Math.abs(estimate-left), da = Math.abs(estimate-above), dc = Math.abs(estimate-corner);
  if (dl <= da && dl <= dc) return left;
  return da <= dc ? above : corner;
}

function decodeAtlas(png) {
  // The fixed frame coordinates correspond to this particular revision of the atlas.
  if (createHash('sha256').update(png).digest('hex') !== clientAtlas.sha256) {
    throw new Error('牌图图集与已核对的切片版本不符');
  }
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
  const stride = width * bytesPerPixel + 1;
  const pieces = [];
  for (let start = 8; start < png.length;) {
    const length = png.readUInt32BE(start);
    if (png.toString('ascii',start+4,start+8) === 'IDAT') pieces.push(png.subarray(start+8,start+8+length));
    start += length + 12;
  }
  const pixels = inflateSync(Buffer.concat(pieces),{maxOutputLength:stride*height});
  if (pixels.length !== stride*height) throw new Error('图集像素行数不符');
  for (let line = 0; line < pixels.length; line += stride) {
    const filter = pixels[line];
    if (!filter) continue;
    for (let i = line+1; i < line+stride; i++) {
      const left = i > line+bytesPerPixel ? pixels[i-bytesPerPixel] : 0;
      const above = line ? pixels[i-stride] : 0;
      const corner = line && i > line+bytesPerPixel ? pixels[i-stride-bytesPerPixel] : 0;
      switch (filter) {
        case 1: pixels[i] += left; break;
        case 2: pixels[i] += above; break;
        case 3: pixels[i] += (left+above) >>> 1; break;
        case 4: pixels[i] += paeth(left,above,corner); break;
        default: throw new Error('图集像素编码无效');
      }
    }
  }
  return {pixels,stride};
}

const crcTable = Uint32Array.from({length:256},(_,index) => {
  let crc = index;
  for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  return crc;
});

function chunk(tag,data) {
  const output = Buffer.alloc(12 + data.length);
  output.writeUInt32BE(data.length);
  output.write(tag,4);
  data.copy(output,8);
  let crc = 0xffffffff;
  for (const value of output.subarray(4,-4)) crc = (crc >>> 8) ^ crcTable[(crc ^ value) & 255];
  output.writeUInt32BE((crc ^ 0xffffffff) >>> 0,output.length-4);
  return output;
}

function framePng({pixels,stride},{x,y,width,height}) {
  const rowBytes = width * bytesPerPixel;
  const raw = Buffer.alloc((rowBytes+1)*height);
  for (let row=0; row<height; row++) {
    const begin = (y+row)*stride + 1 + x*bytesPerPixel;
    pixels.copy(raw,row*(rowBytes+1)+1,begin,begin+rowBytes);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height,4);
  header[8] = 8;
  header[9] = 6; // RGBA
  return Buffer.concat([signature,chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}

const {filename,directory} = workerData;
const atlas = decodeAtlas(await readFile(filename));
await mkdir(directory,{recursive:true});
for (const [key,frame] of Object.entries(clientAtlas.cards)) {
  const file = path.join(directory,key+'.png');
  const temp = file+'.'+randomUUID()+'.tmp';
  try {
    await writeFile(temp,framePng(atlas,frame),{flag:'wx'});
    try {
      await rename(temp,file);
    } catch (error) {
      // Another host process may have installed the same frame while this one was working.
      if (!['EEXIST','EPERM','EACCES'].includes(error.code) || !(await stat(file).catch(() => null))?.isFile()) throw error;
    }
  } finally {
    await rm(temp,{force:true});
  }
}
