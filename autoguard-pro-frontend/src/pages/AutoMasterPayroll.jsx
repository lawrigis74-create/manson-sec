// AutoMasterPayroll.jsx
import React, { useState, useEffect } from 'react';

const AutoMasterPayroll = () => {
  const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });

  const [month, setMonth] = useState(currentMonth);
  const [employees, setEmployees] = useState([
    {
      id: 1,
      name: "DAPHINE MOGAKA",
      payRollNo: 1,
      daysBf: 31,
      attendance: Array(31).fill(1),
      totalDays: 30,
      absent: 1,
      basicPay: 9000,
      deductsBeforeGross: 0,
      grossEarned: 0,
      roundDown: 0,
      taxCharged: 0,
      relief: 100,
      taxDeducted: 200,
      nsf: 50,
      serviceCharge: 150,
      shif: 200,
      housingLevy: 200,
      unionDues: 1500,
      advance: 599,
      loanRepayment: 0,
      totalDeductions: 2999,
      netPay: 6001,
      signature: ""
    },
    {
      id: 2,
      name: "BRIAN OYOO",
      payRollNo: 2,
      daysBf: 30,
      attendance: Array(31).fill(1).map((_, i) => (i >= 16 && i <= 20 ? 0 : 1)),
      totalDays: 26,
      absent: 5,
      basicPay: 7800,
      deductsBeforeGross: 0,
      grossEarned: 0,
      roundDown: 0,
      taxCharged: 0,
      relief: 100,
      taxDeducted: 200,
      nsf: 50,
      serviceCharge: 150,
      shif: 200,
      housingLevy: 200,
      unionDues: 1000,
      advance: 400,
      loanRepayment: 0,
      totalDeductions: 2300,
      netPay: 5500,
      signature: ""
    }
  ]);

  // Auto calculations
  useEffect(() => {
    setEmployees(prev => prev.map(emp => {
      const totalDays = emp.attendance.reduce((sum, day) => sum + (day || 0), 0);
      const grossEarned = Math.floor(emp.basicPay * (totalDays / 31));

      const totalDeductions = 
        (emp.relief || 0) + 
        (emp.taxDeducted || 0) + 
        (emp.nsf || 0) + 
        (emp.serviceCharge || 0) + 
        (emp.shif || 0) + 
        (emp.housingLevy || 0) + 
        (emp.unionDues || 0) + 
        (emp.advance || 0) + 
        (emp.loanRepayment || 0);

      const netPay = grossEarned - totalDeductions;

      return {
        ...emp,
        totalDays,
        grossEarned,
        totalDeductions,
        netPay: Math.max(0, netPay)
      };
    }));
  }, [employees]);

  const updateAttendance = (empId, dayIndex, value) => {
    setEmployees(prev => prev.map(emp => {
      if (emp.id === empId) {
        const newAttendance = [...emp.attendance];
        newAttendance[dayIndex] = parseInt(value) || 0;
        return { ...emp, attendance: newAttendance };
      }
      return emp;
    }));
  };

  const updateField = (empId, field, value) => {
    setEmployees(prev => prev.map(emp => 
      emp.id === empId ? { ...emp, [field]: parseFloat(value) || 0 } : emp
    ));
  };

  const addNewEmployee = () => {
    const newId = Math.max(0, ...employees.map(e => e.id)) + 1;
    setEmployees(prev => [...prev, {
      id: newId,
      name: "",
      payRollNo: newId,
      daysBf: 0,
      attendance: Array(31).fill(0),
      totalDays: 0,
      absent: 31,
      basicPay: 0,
      deductsBeforeGross: 0,
      grossEarned: 0,
      roundDown: 0,
      taxCharged: 0,
      relief: 0,
      taxDeducted: 0,
      nsf: 0,
      serviceCharge: 0,
      shif: 0,
      housingLevy: 0,
      unionDues: 0,
      advance: 0,
      loanRepayment: 0,
      totalDeductions: 0,
      netPay: 0,
      signature: ""
    }]);
  };

  return (
    <div className="min-h-screen p-6 bg-black-50">
      <div className="mx-auto max-w-7xl">
        <h1 className="mb-2 text-3xl font-bold text-center text-black">AUTO MASTER ROLL</h1>
        <h2 className="mb-6 text-xl text-center text-black">PAYROLL SHEET</h2>

        <div className="flex items-center justify-between mb-6">
          <div>
            <label className="block text-sm font-medium text-black">FOR MONTH OF:</label>
            <input 
              type="text" 
              value={month} 
              onChange={(e) => setMonth(e.target.value)}
              className="w-64 px-4 py-2 text-black border rounded border-black-300 focus:outline-none"
            />
          </div>
          <button 
            onClick={addNewEmployee}
            className="px-6 py-2 text-black bg-blue-600 rounded hover:bg-blue-700"
          >
            + Add New Employee
          </button>
        </div>

        <div className="overflow-x-auto rounded-lg shadow-lg">
          <table className="min-w-full text-sm bg-black border border-black-300">
            <thead className="sticky top-0 bg-black-100">
              <tr>
                <th className="p-2 text-black border">NAME</th>
                <th className="p-2 text-black border">PAY ROLL NO.</th>
                <th className="p-2 text-black border">DAYS B/F</th>
                {Array.from({ length: 31 }, (_, i) => (
                  <th key={i} className="p-1 text-center text-black border">{i + 1}</th>
                ))}
                <th className="p-2 text-black border">TOTAL DAYS</th>
                <th className="p-2 text-black border">ABSENT</th>
                <th className="p-2 text-black border">BASIC PAY</th>
                <th className="p-2 text-black border">GROSS EARNED</th>
                <th className="p-2 text-black border">RELIEF</th>
                <th className="p-2 text-black border">TAX DEDUCTED</th>
                <th className="p-2 text-black border">N.S.F</th>
                <th className="p-2 text-black border">SERVICE CHARGE</th>
                <th className="p-2 text-black border">S.H.I.F</th>
                <th className="p-2 text-black border">HOUSING LEVY</th>
                <th className="p-2 text-black border">UNION DUES</th>
                <th className="p-2 text-black border">ADVANCE</th>
                <th className="p-2 text-black border">LOAN REPAYMENT</th>
                <th className="p-2 text-black border">TOTAL DEDUCTIONS</th>
                <th className="p-2 text-black border">NET PAY DUE</th>
                <th className="p-2 text-black border">SIGNATURE / CONFIRMATION</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp, index) => (
                <tr key={emp.id} className={index % 2 === 0 ? "bg-black" : "bg-black-50"}>
                  <td className="p-2 border">
                    <input 
                      type="text" 
                      value={emp.name} 
                      onChange={(e) => updateField(emp.id, 'name', e.target.value)}
                      className="w-full text-black border-0 focus:outline-none"
                    />
                  </td>
                  <td className="p-2 text-center text-black border">{emp.payRollNo}</td>
                  <td className="p-2 text-center text-black border">{emp.daysBf}</td>

                  {emp.attendance.map((day, i) => (
                    <td key={i} className="p-1 text-center border">
                      <input 
                        type="number" 
                        min="0" 
                        max="1"
                        value={day} 
                        onChange={(e) => updateAttendance(emp.id, i, e.target.value)}
                        className="w-8 text-center text-black border-0 focus:outline-none"
                      />
                    </td>
                  ))}

                  <td className="p-2 font-semibold text-center text-black border">{emp.totalDays}</td>
                  <td className="p-2 text-center text-black border">{31 - emp.totalDays}</td>
                  <td className="p-2 border">
                    <input 
                      type="number" 
                      value={emp.basicPay} 
                      onChange={(e) => updateField(emp.id, 'basicPay', e.target.value)}
                      className="w-full text-right text-black border-0 focus:outline-none"
                    />
                  </td>
                  <td className="p-2 font-semibold text-right text-black border">{emp.grossEarned.toLocaleString()}</td>
                  
                  <td className="p-2 border">
                    <input 
                      type="number" 
                      value={emp.relief} 
                      onChange={(e) => updateField(emp.id, 'relief', e.target.value)} 
                      className="w-full text-right text-black border-0 focus:outline-none" 
                    />
                  </td>
                  <td className="p-2 border">
                    <input 
                      type="number" 
                      value={emp.taxDeducted} 
                      onChange={(e) => updateField(emp.id, 'taxDeducted', e.target.value)} 
                      className="w-full text-right text-black border-0 focus:outline-none" 
                    />
                  </td>
                  <td className="p-2 border">
                    <input 
                      type="number" 
                      value={emp.nsf} 
                      onChange={(e) => updateField(emp.id, 'nsf', e.target.value)} 
                      className="w-full text-right text-black border-0 focus:outline-none" 
                    />
                  </td>
                  <td className="p-2 border">
                    <input 
                      type="number" 
                      value={emp.serviceCharge} 
                      onChange={(e) => updateField(emp.id, 'serviceCharge', e.target.value)} 
                      className="w-full text-right text-black border-0 focus:outline-none" 
                    />
                  </td>
                  <td className="p-2 border">
                    <input 
                      type="number" 
                      value={emp.shif} 
                      onChange={(e) => updateField(emp.id, 'shif', e.target.value)} 
                      className="w-full text-right text-black border-0 focus:outline-none" 
                    />
                  </td>
                  <td className="p-2 border">
                    <input 
                      type="number" 
                      value={emp.housingLevy} 
                      onChange={(e) => updateField(emp.id, 'housingLevy', e.target.value)} 
                      className="w-full text-right text-black border-0 focus:outline-none" 
                    />
                  </td>
                  <td className="p-2 border">
                    <input 
                      type="number" 
                      value={emp.unionDues} 
                      onChange={(e) => updateField(emp.id, 'unionDues', e.target.value)} 
                      className="w-full text-right text-black border-0 focus:outline-none" 
                    />
                  </td>
                  <td className="p-2 border">
                    <input 
                      type="number" 
                      value={emp.advance} 
                      onChange={(e) => updateField(emp.id, 'advance', e.target.value)} 
                      className="w-full text-right text-black border-0 focus:outline-none" 
                    />
                  </td>
                  <td className="p-2 border">
                    <input 
                      type="number" 
                      value={emp.loanRepayment} 
                      onChange={(e) => updateField(emp.id, 'loanRepayment', e.target.value)} 
                      className="w-full text-right text-black border-0 focus:outline-none" 
                    />
                  </td>
                  <td className="p-2 font-semibold text-right text-black border">{emp.totalDeductions.toLocaleString()}</td>
                  <td className="p-2 font-bold text-right text-black border">{emp.netPay.toLocaleString()}</td>
                  <td className="p-2 border">
                    <input 
                      type="text" 
                      value={emp.signature} 
                      onChange={(e) => updateField(emp.id, 'signature', e.target.value)}
                      placeholder="Signature"
                      className="w-full text-black border-0 focus:outline-none"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 text-sm text-center text-black">
          Auto Master Payroll • Calculations update automatically
        </div>
      </div>
    </div>
  );
};

export default AutoMasterPayroll;