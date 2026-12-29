// Create file with TF1 and TF2 functions, used by tformula_test.js
// For each function graph with values calculated by ROOT itself is stored

#include <TF1.h>
#include <TF2.h>
#include <TFile.h>
#include <TGraph.h>
#include <TGraph2D.h>
#include <TObjArray.h>

void tformula_test()
{
   const char *formulas1d[] = {
      // C++ functions
      "sin(x)", "cos(x)", "tan(x)", "asin(x/10)", "acos(x/10)", "atan(x)", "atan2(x,2)",
      "sinh(x)", "cosh(x)", "tanh(x)", "asinh(x)", "acosh(x+5)", "atanh(x/10)",
      "exp(x)", "exp2(x)", "expm1(x)", "log(x+5)", "log2(x+5)", "log10(x+5)", "log1p(x+5)",
      "sqrt(x+5)", "cbrt(x)", "pow(x,3)", "hypot(x,2)", "abs(x)", "fabs(x)", "floor(x)", "ceil(x)", "trunc(x)", "round(x)",
      "min(x,2.)", "max(x,2.)", "fmod(x,2)", "int(x)", "erf(x)", "erfc(x)", "tgamma(x+5)", "lgamma(x+5)", "std::sin(x)",
      // functions defined by TFormula
      "sq(x)", "sign(2.,x)", "binomial(5,2)*x",
      // TMath functions
      "TMath::Sin(x)", "TMath::Cos(x)", "TMath::Tan(x)", "TMath::ASin(x/10)", "TMath::ACos(x/10)", "TMath::ATan(x)", "TMath::ATan2(x,2)",
      "TMath::SinH(x)", "TMath::CosH(x)", "TMath::TanH(x)", "TMath::ASinH(x)", "TMath::ACosH(x+5)", "TMath::ATanH(x/10)",
      "TMath::Exp(x)", "TMath::Log(x+5)", "TMath::Log2(x+5)", "TMath::Log10(x+5)", "TMath::Sqrt(x+5)", "TMath::Power(x,3)",
      "TMath::Hypot(x,2.)", "TMath::Sq(x)", "TMath::Abs(x)", "TMath::Sign(2.,x)", "TMath::Min(x,2.)", "TMath::Max(x,2.)",
      "TMath::Floor(x)", "TMath::Ceil(x)", "TMath::FloorNint(x)", "TMath::CeilNint(x)", "TMath::Nint(x)",
      "TMath::Erf(x)", "TMath::Erfc(x)", "TMath::Freq(x)", "TMath::Gamma(x+5)", "TMath::LnGamma(x+5)", "TMath::Factorial(5)*x",
      "TMath::Binomial(7,3)*x", "TMath::Poisson(x+5,3)", "TMath::PoissonI(x+5,3)", "TMath::CauchyDist(x,1,2)",
      "TMath::Gaus(x)", "TMath::Gaus(x,1,2,true)", "TMath::BreitWigner(x)", "TMath::BreitWigner(x,1,2)", "TMath::Landau(x)", "TMath::Landau(x,1,2)",
      // constants
      "pi*x", "e*x", "sqrt2*x", "ln10*x", "loge*x", "eg*x", "c*x", "g*x", "h*x", "k*x", "sigma*x", "r*x", "e*1.e-2+x",
      "TMath::Pi()*x", "TMath::E()*x", "TMath::Sqrt2()*x", "TMath::Ln10()*x", "TMath::LogE()*x", "TMath::EulerGamma()*x",
      "TMath::DegToRad()*x", "TMath::RadToDeg()*x", "TMath::C()*x",
      // variable as array element, conditions
      "x[0]*2", "sin(x[0])*x", "x>1", "(x>1&&x<3)*x", "x>1?sin(x):cos(x)",
      // power operator
      "x^2", "x^10", "-x^2", "(x+1)^2", "(x+6)^-1.5", "sin(x)^2", "2*x^2+1", "2^3^2+x", "((x+1)*(x-1))^2",
      // functions with parameters
      "gaus", "gausn", "expo", "landau", "landaun", "pol3", "cheb3", "crystalball", "gaus(0)+pol1(3)",
      "[0]*TMath::Erf((x-[1])/[2])", "0.5*[0]*(1+TMath::Erf((x-[1])/(sqrt(2)*[2])))", "[A]*tanh([B]*x)"
   };

   const char *formulas2d[] = {
      "x[0]*x[1]", "tanh(x)*floor(y)", "atan2(y,x)", "TMath::Erf(x)*TMath::Max(x,y)", "x^2+(x+y)^3", "xygaus"
   };

   const double pars[] = {1.5, 2.3, 0.8, -1.2, 0.5},
                points[] = {-3.7, -2.5, -1, -0.3, 0.4, 1, 1.5, 2.5, 3.2};

   TObjArray funcs, graphs;

   for (auto formula : formulas1d) {
      auto func = new TF1(TString::Format("f%d", funcs.GetEntriesFast()), formula, -4, 4);
      func->SetParameters(pars);
      auto graph = new TGraph;
      for (auto x : points)
         graph->SetPoint(graph->GetN(), x, func->Eval(x));
      funcs.Add(func);
      graphs.Add(graph);
   }

   for (auto formula : formulas2d) {
      auto func = new TF2(TString::Format("f%d", funcs.GetEntriesFast()), formula, -4, 4, -4, 4);
      func->SetParameters(pars);
      auto graph = new TGraph2D;
      graph->SetDirectory(nullptr);
      for (auto x : points)
         for (auto y : points)
            graph->SetPoint(graph->GetN(), x, y, func->Eval(x, y));
      funcs.Add(func);
      graphs.Add(graph);
   }

   TFile f("tformula_test.root", "RECREATE");
   f.WriteObject(&funcs, "funcs");
   f.WriteObject(&graphs, "graphs");
}
