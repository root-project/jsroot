import { version } from '../../modules/core.mjs';
import { openFile } from '../../modules/io.mjs';
import { provideEvalPar } from '../../modules/base/func.mjs';

// test evaluation of TF1 and TF2 formulas in JavaScript, file created with tformula_test.cxx

console.log(`JSROOT version ${version}`);

const nfuncs = 142;

let filename = './tformula_test.root',
    any_error = false,
    err_cnt = 0;

if (process?.argv && process.argv[2])
   filename = process.argv[2];

function failure(msg) {
   any_error = true;
   if (err_cnt++ < 10)
      console.error(`FAILURE: ${msg}`);
}

function checkFunction(func, graph) {
   if (func.fSave.length)
      return `has ${func.fSave.length} saved points, formula is not tested`;

   try {
      if (!provideEvalPar(func))
         return 'not supported';

      for (let i = 0; i < graph.fNpoints; ++i) {
         const x = graph.fX[i], y = graph.fY[i],
               is2d = func._typename === 'TF2',
               expected = is2d ? graph.fZ[i] : y,
               value = is2d ? func.evalPar(x, y) : func.evalPar(x);

         if (!Number.isFinite(value) || (Math.abs(value - expected) > 1e-9 * Math.abs(expected)))
            return `value ${value} at x=${x}${is2d ? ` y=${y}` : ''} expected ${expected}`;
      }
   } catch (err) {
      return err.message;
   }
}

const file = await openFile(filename),
      funcs = await file.readObject('funcs'),
      graphs = await file.readObject('graphs');

if (funcs.arr.length !== nfuncs)
   failure(`expected ${nfuncs} functions but got ${funcs.arr.length}`);

funcs.arr.forEach((func, indx) => {
   const res = checkFunction(func, graphs.arr[indx]);
   if (res)
      failure(`${func._typename} ${func.fTitle} - ${res}`);
});

if (any_error) {
   console.error(`\nFAILURE when evaluate formulas, ${err_cnt} errors`);
   process.exit(1);
} else
   console.log(`OK: ${funcs.arr.length} functions\n\nTest OK`);
