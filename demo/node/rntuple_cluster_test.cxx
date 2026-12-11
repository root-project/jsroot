// macro to create rntuple_cluster_test.root used by rntuple_cluster_test.js
// file has several clusters to test reading of nested fields after cluster boundary
// root -l -b -q rntuple_cluster_test.cxx+

#include <ROOT/RNTupleModel.hxx>
#include <ROOT/RNTupleWriter.hxx>

#include <map>
#include <memory>
#include <optional>
#include <string>
#include <tuple>
#include <vector>

class ClusterTestClass {
   public:
      std::string fName;
      std::vector<int> fValues;
};

#ifdef __ROOTCLING__
#pragma link C++ class std::map<std::string,float>+;
#pragma link C++ class std::tuple<std::string,int>+;
#pragma link C++ class ClusterTestClass+;
#endif

// Number of events and number of events in each cluster
constexpr int kNEvents = 30;
constexpr int kClusterSize = 10;

void rntuple_cluster_test()
{
   auto model = ROOT::RNTupleModel::Create();

   auto IntField = model->MakeField<int>("IntField");
   auto StringField = model->MakeField<std::string>("StringField");
   auto VectInt = model->MakeField<std::vector<int>>("VectInt");
   auto VectString = model->MakeField<std::vector<std::string>>("VectString");
   auto Vect2Float = model->MakeField<std::vector<std::vector<float>>>("Vect2Float");
   auto MapStringFloat = model->MakeField<std::map<std::string,float>>("MapStringFloat");
   auto TupleField = model->MakeField<std::tuple<std::string,int>>("TupleField");
   auto ClassField = model->MakeField<ClusterTestClass>("ClassField");
   auto OptInt = model->MakeField<std::optional<int>>("OptInt");
   auto OptString = model->MakeField<std::optional<std::string>>("OptString");
   auto PtrInt = model->MakeField<std::unique_ptr<int>>("PtrInt");
   auto VectOptInt = model->MakeField<std::vector<std::optional<int>>>("VectOptInt");

   auto writer = ROOT::RNTupleWriter::Recreate(std::move(model), "Data", "rntuple_cluster_test.root");

   for (int i = 0; i < kNEvents; i++) {
      *IntField = i;
      *StringField = "entry_" + std::to_string(i);

      *TupleField = { "tuple_" + std::to_string(i), i * 3 };

      ClassField->fName = "name_" + std::to_string(i);
      ClassField->fValues.clear();
      for (int j = 0; j < i % 4; ++j)
         ClassField->fValues.emplace_back(i * 10 + j);

      if (i % 3 == 0)
         OptInt->reset();
      else
         *OptInt = i * 7;

      if (i % 4 == 1)
         OptString->reset();
      else
         *OptString = "opt_" + std::to_string(i);

      if (i % 5 == 2)
         PtrInt->reset();
      else
         *PtrInt = std::make_unique<int>(i * 2);

      VectInt->clear();
      VectString->clear();
      Vect2Float->clear();
      MapStringFloat->clear();
      VectOptInt->clear();

      int npx = (i + 2) % 5;
      for (int j = 0; j < npx; ++j) {
         VectInt->emplace_back(i - j);
         VectString->emplace_back("str_" + std::to_string(i) + "_" + std::to_string(j));
         MapStringFloat->emplace("key_" + std::to_string(j), i + j * 0.5);

         std::vector<float> vf;
         for (int k = 0; k < 1 + (i + j) % 3; ++k)
            vf.emplace_back(i + k * 0.25);
         Vect2Float->emplace_back(vf);

         if ((i + j) % 2 == 0)
            VectOptInt->emplace_back(i + j);
         else
            VectOptInt->emplace_back(std::nullopt);
      }

      writer->Fill();

      // start new cluster
      if ((i + 1) % kClusterSize == 0)
         writer->CommitCluster();
   }
}
