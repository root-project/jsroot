import { version, openFile, TSelector } from 'jsroot';
import { rntupleProcess } from 'jsroot/rntuple';

// check reading of nested fields and std::optional in RNTuple with several clusters,
// file created with rntuple_cluster_test.cxx

console.log(`JSROOT version ${version}`);

let filename = './rntuple_cluster_test.root',
    any_error = false;

if (process?.argv && process.argv[2])
   filename = process.argv[2];

const file = await openFile(filename),
      rntuple = await file.readObject('Data'),
      fields = ['IntField', 'StringField', 'VectInt', 'VectString', 'Vect2Float', 'MapStringFloat',
                'TupleField', 'ClassField', 'OptInt', 'OptString', 'PtrInt', 'VectOptInt'];

// same values as filled in rntuple_cluster_test.cxx
function expectedEntry(i) {
   const res = {
      IntField: i,
      StringField: `entry_${i}`,
      VectInt: [],
      VectString: [],
      Vect2Float: [],
      MapStringFloat: [],
      TupleField: { _0: `tuple_${i}`, _1: i * 3 },
      ClassField: { _typename: 'ClusterTestClass', fName: `name_${i}`, fValues: [] },
      OptInt: (i % 3 === 0) ? null : i * 7,
      OptString: (i % 4 === 1) ? null : `opt_${i}`,
      PtrInt: (i % 5 === 2) ? null : i * 2,
      VectOptInt: []
   };

   for (let j = 0; j < i % 4; ++j)
      res.ClassField.fValues.push(i * 10 + j);

   const npx = (i + 2) % 5;
   for (let j = 0; j < npx; ++j) {
      res.VectInt.push(i - j);
      res.VectString.push(`str_${i}_${j}`);
      res.MapStringFloat.push({ first: `key_${j}`, second: i + j * 0.5 });
      const vf = [];
      for (let k = 0; k < 1 + (i + j) % 3; ++k)
         vf.push(i + k * 0.25);
      res.Vect2Float.push(vf);
      res.VectOptInt.push((i + j) % 2 === 0 ? i + j : null);
   }

   return res;
}

async function testReading(title, entries, args) {
   const selector = new TSelector(),
         processed = [];

   fields.forEach(name => selector.addBranch(name));

   selector.Process = function(entry) {
      processed.push(entry);
      const expected = expectedEntry(entry);
      for (const name of fields) {
         const value = JSON.stringify(this.tgtobj[name]),
               expect = JSON.stringify(expected[name]);
         if (value !== expect) {
            any_error = true;
            console.error(`FAILURE: ${title} ${name} at entry ${entry} expected ${expect} but got ${value}`);
         }
      }
   };

   try {
      await rntupleProcess(rntuple, selector, args);
   } catch (err) {
      any_error = true;
      console.error(`FAILURE: ${title} reading stopped with error: ${err.message}`);
      return;
   }

   if (JSON.stringify(processed) !== JSON.stringify(entries)) {
      any_error = true;
      console.error(`FAILURE: ${title} expected entries ${entries} but got ${processed}`);
   } else
      console.log(`${title}: processed ${processed.length} entries`);
}

// file has 3 clusters with 10 entries each
const all = [];
for (let i = 0; i < 30; ++i)
   all.push(i);

await testReading('all entries', all);

// selected entries in different clusters, including first and last entries in the cluster
const elist1 = [3, 9, 10, 11, 17, 20, 25, 29];
await testReading('entries list', elist1, { elist: elist1 });

// second cluster skipped completely
const elist2 = [5, 24];
await testReading('entries list with skipped cluster', elist2, { elist: elist2 });

// start reading in the middle of second cluster
await testReading('entries range', all.slice(14, 26), { firstentry: 14, numentries: 12 });

if (any_error) {
   console.error('\nFAILURE when reading RNTuple with several clusters');
   process.exit(1);
} else
   console.log('\nTest OK');
