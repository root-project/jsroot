import { version, openFile } from 'jsroot';
import { TSelector, treeProcess, treeDraw } from 'jsroot/tree';

// test methods of ROOT::Math::LorentzVector, file created with tree_lorentz_test.cxx

console.log(`JSROOT version ${version}`);

const nentries = 100;

let filename = './tree_lorentz_test.root',
    any_error = false,
    err_cnt = 0,
    cnt = 0,
    nsel = 0;

if (process?.argv && process.argv[2])
   filename = process.argv[2];

function failure(msg) {
   any_error = true;
   if (err_cnt++ < 10)
      console.error(`FAILURE: ${msg}`);
}

const file = await openFile(filename),
      tree = await file.readObject('t'),
      selector = new TSelector();

['v', 'pt', 'eta', 'p'].forEach(name => selector.addBranch(name));

selector.Process = function() {
   const { v, pt, eta, p } = this.tgtobj;

   // methods of vector and of its coordinates should return same values as ROOT
   for (const obj of [v, v.fCoordinates]) {
      for (const [name, expected] of [['Pt', pt], ['Eta', eta], ['P', p]]) {
         const value = obj[name]();
         if (!(Math.abs(value - expected) < 1e-10))
            failure(`entry ${cnt} ${obj._typename} ${name}() ${value} expected ${expected}`);
      }
   }

   if (pt > 5)
      nsel++;
   cnt++;
};

await treeProcess(tree, selector);

if (cnt !== nentries)
   failure(`expected ${nentries} tree entries but got ${cnt}`);

const elist = await treeDraw(tree, '::v.Pt()>5>>elist');
if (elist.length !== nsel)
   failure(`cut v.Pt()>5 selects ${elist.length} entries, expected ${nsel}`);

if (any_error) {
   console.error('\nFAILURE when using LorentzVector methods');
   process.exit(1);
} else
   console.log(`OK: tree with ${cnt} entries\n\nTest OK`);
