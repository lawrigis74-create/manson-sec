import React from 'react';

const MyProfile = () => {
  return (
    <div className="bg-[#f6f8f7] max-w-2xl mx-auto">
      <h1 className="mb-8 text-3xl font-bold text-green-800">My Profile</h1>

      <div className="p-8 bg-white shadow-sm rounded-2xl">
        <div className="flex flex-col items-center mb-10">
          <div className="flex items-center justify-center mb-4 text-5xl font-bold text-white bg-green-800 rounded-full w-28 h-28">
            JD
          </div>
          <h2 className="text-2xl font-semibold text-green-800">John Doe</h2>
          <p className="text-green-700">Senior Storekeeper</p>
          <p className="mt-1 text-sm text-green-600">Employee ID: MSK-4782</p>
        </div>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-green-700">Email</p>
              <p className="font-medium text-green-800">john.doe@mansonsecurity.com</p>
            </div>
            <div>
              <p className="text-sm text-green-700">Phone</p>
              <p className="font-medium text-green-800">+254 712 345 678</p>
            </div>
          </div>

          <div>
            <p className="text-sm text-green-700">Department</p>
            <p className="font-medium text-green-800">Logistics & Stores</p>
          </div>

          <div>
            <p className="text-sm text-green-700">Joined Date</p>
            <p className="font-medium text-green-800">March 12, 2024</p>
          </div>

          <div className="pt-6 border-t">
            <button className="w-full py-4 font-medium text-green-800 border border-green-800 rounded-xl hover:bg-green-50">
              Change Password
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyProfile;