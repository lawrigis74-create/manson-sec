// AutoMasterPayroll.jsx
import React, { useState, useEffect, useMemo } from 'react';

const AutoMasterPayroll = () => {
  const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });

  const [month, setMonth] = useState(currentMonth);
  const [allStaff, setAllStaff] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch staff
  useEffect(() => {
    const fetchStaff = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/staff');

        if (response.ok) {
          const staffData = await response.json();
          const formatted = staffData.map((staff, idx) => ({
            id: staff.id || idx + 1,
            name: staff.name || staff.full_name || "Unknown",
            staffId: staff.staff_id || staff.id || "",
            basicPay: parseFloat(staff.basic_pay) || 0,
          }));
          setAllStaff(formatted);
          setEmployees(formatted.map(s => createPayrollRow(s)));
        } else {
          throw new Error('API not available');
        }
      } catch (error) {
        console.warn("Using fallback data");
        const fallback = [
          { id: 1, name: "DAPHINE MOGAKA", staffId: "1001", basicPay: 9000 },
          { id: 2, name: "BRIAN OYOO", staffId: "1002", basicPay: 7800 }
        ];
        setAllStaff(fallback);
        setEmployees(fallback.map(s => createPayrollRow(s)));
      } finally {
        setLoading(false);
      }
    };

    fetchStaff();
  }, []);

  const createPayrollRow = (staff) => ({
    ...staff,
    daysBf: 31,
    attendance: Array(31).fill(1),
    totalDays: 30,
    absent: 1,
    relief: 100,
    taxDeducted: 200,
    nsf: 50,
    serviceCharge: 150,
    shif: 200,
    housingLevy: 200,
    unionDues: 1500,
    advance: 0,
    loanRepayment: 0,
    totalDeductions: 0,
    netPay: 0,
    signature: ""
  });

  const calculatedEmployees = useMemo(() => {
    return employees.map(emp => {
      const totalDays = emp.attendance.reduce((sum, day) => sum + (day || 0), 0);
      const grossEarned = Math.floor((emp.basicPay || 0) * (totalDays / 31));

      const totalDeductions = 
        (emp.relief || 0) + (emp.taxDeducted || 0) + (emp.nsf || 0) +
        (emp.serviceCharge || 0) + (emp.shif || 0) + (emp.housingLevy || 0) +
        (emp.unionDues || 0) + (emp.advance || 0) + (emp.loanRepayment || 0);

      const netPay = Math.max(0, grossEarned - totalDeductions);

      return { ...emp, totalDays, grossEarned, totalDeductions, netPay };
    });
  }, [employees]);

  const updateAttendance = (empId, dayIndex, value) => {
    setEmployees(prev => prev.map(emp =>
      emp.id === empId
        ? { ...emp, attendance: emp.attendance.map((d, i) => i === dayIndex ? parseInt(value) || 0 : d) }
        : emp
    ));
  };

  const updateField = (empId, field, value) => {
    setEmployees(prev => prev.map(emp =>
      emp.id === empId ? { ...emp, [field]: parseFloat(value) || 0 } : emp
    ));
  };

  const addEmployee = () => {
    if (!searchTerm.trim()) return;

    const term = searchTerm.trim().toLowerCase();
    const staffToAdd = allStaff.find(s => 
      s.staffId.toString().toLowerCase() === term || 
      s.name.toLowerCase().includes(term)
    );

    if (!staffToAdd) {
      alert(`Staff "${searchTerm}" not found.`);
      return;
    }

    if (employees.some(emp => emp.staffId.toString().toLowerCase() === staffToAdd.staffId.toString().toLowerCase())) {
      alert("Staff member already added.");
      return;
    }

    setEmployees(prev => [...prev, createPayrollRow(staffToAdd)]);
    setSearchTerm('');
  };

  const totalNetPay = calculatedEmployees.reduce((sum, emp) => sum + (emp.netPay || 0), 0);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-[#f6f8f7] text-green-800">Loading Payroll...</div>;
  }

  return (
    <div className="min-h-screen p-6 bg-[#f6f8f7] text-green-800">
      <div className="mx-auto max-w-7xl">
        <h1 className="mb-1 text-4xl font-bold text-center">AUTO MASTER ROLL</h1>
        <h2 className="mb-8 text-xl text-center">PAYROLL SHEET</h2>

        {/* Add Staff Section */}
        <div className="bg-white p-5 rounded-xl border border-green-200 mb-8">
          <p className="font-medium mb-2">ADD STAFF MEMBER</p>
          <div className="flex gap-3">
            <input
              type="text"
              placeholder="Enter Staff ID (e.g. Mssl-0050)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addEmployee()}
              className="flex-1 px-4 py-3 border border-green-200 rounded-lg focus:outline-none focus:border-green-500 bg-white"
            />
            <button
              onClick={addEmployee}
              className="px-8 py-3 bg-green-700 hover:bg-green-800 text-white font-medium rounded-lg transition-colors"
            >
              + Add to Payroll
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl shadow-lg">
          <table className="min-w-full text-sm bg-white border border-green-200">
            <thead className="sticky top-0 bg-green-50">
              <tr>
                <th className="p-3 text-left font-semibold border-b">NAME</th>
                <th className="p-3 text-center font-semibold border-b">STAFF ID</th>
                <th className="p-3 text-center font-semibold border-b">DAYS B/F</th>
                {Array.from({ length: 31 }, (_, i) => (
                  <th key={i} className="p-2 text-center font-semibold border-b text-xs">{i + 1}</th>
                ))}
                <th className="p-3 text-center font-semibold border-b">TOTAL DAYS</th>
                <th className="p-3 text-center font-semibold border-b">ABSENT</th>
                <th className="p-3 text-right font-semibold border-b">BASIC PAY</th>
                <th className="p-3 text-right font-semibold border-b">GROSS EARNED</th>
                <th className="p-3 text-right font-semibold border-b">RELIEF</th>
                <th className="p-3 text-right font-semibold border-b">TAX DEDUCTED</th>
                <th className="p-3 text-right font-semibold border-b">N.S.F</th>
                <th className="p-3 text-right font-semibold border-b">SERVICE CHARGE</th>
                <th className="p-3 text-right font-semibold border-b">S.H.I.F</th>
                <th className="p-3 text-right font-semibold border-b">HOUSING LEVY</th>
                <th className="p-3 text-right font-semibold border-b">UNION DUES</th>
                <th className="p-3 text-right font-semibold border-b">ADVANCE</th>
                <th className="p-3 text-right font-semibold border-b">LOAN REPAYMENT</th>
                <th className="p-3 text-right font-semibold border-b">TOTAL DEDUCTIONS</th>
                <th className="p-3 text-right font-semibold border-b">NET PAY DUE</th>
                <th className="p-3 text-center font-semibold border-b">SIGNATURE</th>
              </tr>
            </thead>
            <tbody>
              {calculatedEmployees.map((emp, index) => (
                <tr key={emp.id} className={index % 2 === 0 ? "bg-white" : "bg-green-50"}>
                  <td className="p-3 font-medium border-b">{emp.name}</td>
                  <td className="p-3 text-center font-medium border-b">{emp.staffId}</td>
                  <td className="p-3 text-center border-b">{emp.daysBf}</td>

                  {emp.attendance.map((day, i) => (
                    <td key={i} className="p-1 text-center border-b">
                      <input
                        type="number"
                        min="0"
                        max="1"
                        value={day}
                        onChange={(e) => updateAttendance(emp.id, i, e.target.value)}
                        className="w-8 text-center bg-transparent focus:outline-none text-green-800"
                      />
                    </td>
                  ))}

                  <td className="p-3 font-semibold text-center border-b">{emp.totalDays}</td>
                  <td className="p-3 text-center border-b">{31 - emp.totalDays}</td>

                  <td className="p-3 border-b">
                    <input
                      type="number"
                      value={emp.basicPay}
                      onChange={(e) => updateField(emp.id, 'basicPay', e.target.value)}
                      className="w-full text-right bg-transparent focus:outline-none text-green-800"
                    />
                  </td>

                  <td className="p-3 font-semibold text-right border-b">{emp.grossEarned.toLocaleString()}</td>

                  {['relief', 'taxDeducted', 'nsf', 'serviceCharge', 'shif', 'housingLevy', 'unionDues', 'advance', 'loanRepayment'].map(field => (
                    <td key={field} className="p-3 border-b">
                      <input
                        type="number"
                        value={emp[field] || 0}
                        onChange={(e) => updateField(emp.id, field, e.target.value)}
                        className="w-full text-right bg-transparent focus:outline-none text-green-800"
                      />
                    </td>
                  ))}

                  <td className="p-3 font-semibold text-right border-b">{emp.totalDeductions.toLocaleString()}</td>
                  <td className="p-3 font-bold text-right border-b text-lg">{emp.netPay.toLocaleString()}</td>
                  <td className="p-3 border-b">
                    <input
                      type="text"
                      value={emp.signature}
                      placeholder="Signature"
                      onChange={(e) => updateField(emp.id, 'signature', e.target.value)}
                      className="w-full text-center bg-transparent focus:outline-none text-green-800"
                    />
                  </td>
                </tr>
              ))}

              <tr className="bg-green-100 font-bold">
                <td colSpan={19} className="p-4 text-right text-lg border-t-2 border-green-300">TOTAL NET PAY DUE</td>
                <td className="p-4 text-right text-xl border-t-2 border-green-300">{totalNetPay.toLocaleString()}</td>
                <td className="p-4 border-t-2 border-green-300"></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-6 text-center text-sm">
          Auto Master Payroll • Calculations update automatically
        </div>
      </div>
    </div>
  );
};

export default AutoMasterPayroll;