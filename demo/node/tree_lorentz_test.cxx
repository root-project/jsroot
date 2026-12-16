// Create file with ROOT::Math::LorentzVector branch, used by tree_lorentz_test.js
// Branches pt, eta and p store values calculated by ROOT itself

#include <TFile.h>
#include <TTree.h>
#include <Math/Vector4D.h>

void tree_lorentz_test()
{
   TFile f("tree_lorentz_test.root", "RECREATE");
   TTree t("t", "LorentzVector branch");

   ROOT::Math::XYZTVector v;
   double pt, eta, p;

   t.Branch("v", &v);
   t.Branch("pt", &pt);
   t.Branch("eta", &eta);
   t.Branch("p", &p);

   for (int i = 0; i < 100; ++i) {
      v.SetXYZT(1 + i % 7, i % 5 - 2, 3 * (i % 11 - 5), 50 + i);
      pt = v.Pt();
      eta = v.Eta();
      p = v.P();
      t.Fill();
   }

   t.Write();
}
