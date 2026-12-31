import { version, openFile, makeSVG } from 'jsroot';

// test drawing of sub-pads with same names, file created with pad_names_test.cxx

console.log(`JSROOT version ${version}`);

let filename = './pad_names_test.root';

if (process?.argv && process.argv[2])
   filename = process.argv[2];

const file = await openFile(filename),
      object = await file.readObject('c'),
      svg = await makeSVG({ object, width: 1000, height: 600 }),
      // split SVG by sub-pads and count histogram frames in each of them
      frames = svg.split('<svg viewBox=').slice(1).map(pad => pad.split('overflow="hidden"').length - 1).join(),
      // two pads of divided canvas, each with "pad1" and "pad2" inside
      expected = '0,1,1,0,1,1';

if (frames !== expected) {
   console.error(`FAILURE: number of frames in sub-pads ${frames} expected ${expected}`);
   process.exit(1);
} else
   console.log('OK: all sub-pads are drawn\n\nTest OK');
