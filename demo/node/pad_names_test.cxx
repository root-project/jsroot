// Create canvas with two ratio plots, used by pad_names_test.js
// Both plots have sub-pads with the same names "pad1" and "pad2"

#include <TCanvas.h>
#include <TFile.h>
#include <TH1.h>
#include <TPad.h>
#include <TString.h>

void pad_names_test()
{
   TFile f("pad_names_test.root", "RECREATE");
   TH1::AddDirectory(kFALSE);

   auto c = new TCanvas("c", "Two ratio plots", 1000, 600);
   c->Divide(2, 1);

   for (int k = 0; k < 2; ++k) {
      auto h = new TH1F(TString::Format("h%d", k), k ? "second;mass;n" : "first;pt;n", 20, 0, k ? 100 : 20);
      auto r = new TH1F(TString::Format("r%d", k), k ? ";mass;ratio" : ";pt;ratio", 20, 0, k ? 100 : 20);
      for (int i = 1; i <= 20; ++i) {
         h->SetBinContent(i, k ? 100 - (i - 12) * (i - 12) : 400. / i);
         r->SetBinContent(i, 1 + 0.02 * (i % 5));
      }

      c->cd(k + 1);
      auto pad1 = new TPad("pad1", "pad1", 0, 0.3, 1, 1);
      pad1->Draw();
      auto pad2 = new TPad("pad2", "pad2", 0, 0, 1, 0.3);
      pad2->Draw();

      pad1->cd();
      h->Draw();
      pad2->cd();
      r->Draw();
   }

   c->Update();
   c->Write();
}
