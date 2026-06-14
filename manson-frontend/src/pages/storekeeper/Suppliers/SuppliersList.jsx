import React from 'react';
import { Plus, Phone, Mail } from 'lucide-react';

const SuppliersList = () => {
  const suppliers = [
    { id: 1, name: "Elite Uniform Suppliers", contact: "Mr. James Kariuki", phone: "+254 722 456 789", email: "sales@eliteuniforms.co.ke", items: "Uniforms, Raincoats" },
    { id: 2, name: "SecureTech Solutions", contact: "Ms. Aisha Mohammed", phone: "+254 711 234 567", email: "info@securetech.co.ke", items: "Radios, Cameras, Flashlights" },
    { id: 3, name: "Swift Logistics Ltd", contact: "Mr. Peter Omondi", phone: "+254 733 987 654", email: "peter@swiftlogistics.com", items: "Baton, Boots, Belts" },
  ];

  return (
    <div className="bg-[#f6f8f7]">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-green-800">Suppliers</h1>
        <button className="flex items-center gap-2 px-5 py-3 text-white bg-green-800 rounded-xl hover:bg-green-700">
          <Plus className="w-5 h-5" /> Add Supplier
        </button>
      </div>

      <div className="bg-white shadow-sm rounded-2xl">
        {suppliers.map((supplier) => (
          <div key={supplier.id} className="p-6 border-b last:border-0 hover:bg-green-50">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-semibold text-green-800">{supplier.name}</h3>
                <p className="text-green-700">{supplier.contact}</p>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-2 text-sm text-green-700">
                  <Phone className="w-4 h-4" /> {supplier.phone}
                </div>
                <div className="flex items-center gap-2 mt-1 text-sm text-green-700">
                  <Mail className="w-4 h-4" /> {supplier.email}
                </div>
              </div>
            </div>
            <p className="mt-4 text-sm text-green-600">
              Supplies: <span className="font-medium">{supplier.items}</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SuppliersList;