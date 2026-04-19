// payroll.jsx
import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { useReactToPrint } from 'react-to-print';

const Payroll = () => {
  const [employees, setEmployees] = useState([
    {
      id: 1,
      name: "Daphne Mogaka",
      payRollNo: 1,
      attendance: Array(31).fill(true), // Days 1 to 31 (index 0 unused)
      basicPay: 9000,
      taxCharge: 100,
      monthPersRelief: 200,
      taxDeduct: 50,
      nsf: 150,
      serviveCharg: 200,
      shif: 150,
      housingLevy: 200,
      unionDue: 200,
      loanAdvance: 1500,
    },
    {
      id: 2,
      name: "Brian Oyoo",
      payRollNo: 2,
      attendance: Array(31).fill(true).map((_, i) => i !== 13 && i !== 14 && i !== 15 && i !== 16 && i !== 31), // Example absences
      basicPay: 7800,
      taxCharge: 100,
      monthPersRelief: 200,
      taxDeduct: 50,
      nsf: 150,
      serviveCharg: 200,
      shif: 150,
      housingLevy: 200,
      unionDue: 200,
      loanAdvance: 1000,
    }
  ]);

  const [newEmployee, setNewEmployee] = useState({ name: "", basicPay: "", payRollNo: "" });
  const printRef = useRef();

  // Calculate days worked
  const getDaysWorked = (attendance) => attendance.filter(Boolean).length;

  // Auto-calculate for one employee
  const calculateEmployee = (emp) => {
    const daysWorked = getDaysWorked(emp.attendance);
    const grossPay = Math.floor((emp.basicPay / 30) * daysWorked); // Pro-rate based on days
    const roundDownTo = Math.floor(grossPay);

    const totalDeduction =
      (emp.taxCharge || 0) +
      (emp.monthPersRelief || 0) +
      (emp.taxDeduct || 0) +
      (emp.nsf || 0) +
      (emp.serviveCharg || 0) +
      (emp.shif || 0) +
      (emp.housingLevy || 0) +
      (emp.unionDue || 0) +
      (emp.loanAdvance || 0);

    const netPay = Math.max(0, roundDownTo - totalDeduction);

    return {
      ...emp,
      daysWorked,
      grossPay,
      roundDownTo,
      totalDeduction: Math.max(0, totalDeduction),
      netPay
    };
  };

  const updateEmployee = (id, field, value) => {
    setEmployees(prev =>
      prev.map(emp => {
        if (emp.id === id) {
          let updated = { ...emp };
          if (field === 'name' || field === 'payRollNo') {
            updated[field] = value;
          } else if (field === 'basicPay') {
            updated.basicPay = Number(value) || 0;
          } else {
            updated[field] = Number(value) || 0;
          }
          return calculateEmployee(updated);
        }
        return emp;
      })
    );
  };

  const toggleAttendance = (id, day) => {
    setEmployees(prev =>
      prev.map(emp => {
        if (emp.id === id) {
          const newAttendance = [...emp.attendance];
          newAttendance[day] = !newAttendance[day];
          const updated = { ...emp, attendance: newAttendance };
          return calculateEmployee(updated);
        }
        return emp;
      })
    );
  };

  const addEmployee = () => {
    if (!newEmployee.name || !newEmployee.basicPay) return;

    const newEmp = {
      id: Date.now(),
      name: newEmployee.name,
      payRollNo: Number(newEmployee.payRollNo) || employees.length + 1,
      attendance: Array(31).fill(true),
      basicPay: Number(newEmployee.basicPay),
      taxCharge: 0,
      monthPersRelief: 0,
      taxDeduct: 0,
      nsf: 0,
      serviveCharg: 0,
      shif: 0,
      housingLevy: 0,
      unionDue: 0,
      loanAdvance: 0,
    };

    setEmployees(prev => [...prev, calculateEmployee(newEmp)]);
    setNewEmployee({ name: "", basicPay: "", payRollNo: "" });
  };

  const removeEmployee = (id) => {
    setEmployees(prev => prev.filter(emp => emp.id !== id));
  };

  // Totals
  const totals = employees.reduce((acc, emp) => {
    const calc = calculateEmployee(emp);
    return {
      daysWorked: acc.daysWorked + calc.daysWorked,
      basicPay: acc.basicPay + calc.basicPay,
      grossPay: acc.grossPay + calc.grossPay,
      totalDeduction: acc.totalDeduction + calc.totalDeduction,
      netPay: acc.netPay + calc.netPay,
    };
  }, { daysWorked: 0, basicPay: 0, grossPay: 0, totalDeduction: 0, netPay: 0 });

  // Export to Excel
  const exportToExcel = () => {
    const data = employees.map(emp => {
      const calc = calculateEmployee(emp);
      return {
        NAME: emp.name,
        "TOTAL DAYS OF O/T": calc.daysWorked,
        ABSENT: 31 - calc.daysWorked,
        "BASIC PAY": emp.basicPay,
        "GROSS PAY": calc.grossPay,
        "DEDUCTS BEFORE GROSS": 0,
        "ROUND DOWN TO": calc.roundDownTo,
        "TAX CHARGE": emp.taxCharge,
        "MONTH PERS RELIEF": emp.monthPersRelief,
        "TAX DEDUCT": emp.taxDeduct,
        "N.S.F": emp.nsf,
        "SERVIVE CHARG": emp.serviveCharg,
        "S.H.I.F": emp.shif,
        "HOUSING LEVY": emp.housingLevy,
        "UNION DUE": emp.unionDue,
        "LOAN ADVANCE": emp.loanAdvance,
        "TOTAL DEDUCTION": calc.totalDeduction,
        "NET PAY": calc.netPay,
        SIGNATURE: ""
      };
    });

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Payroll");
    XLSX.writeFile(wb, `MasterRoll_${new Date().toISOString().slice(0,10)}.xlsx`);
  };

  // Print to PDF
  const handlePrint = useReactToPrint({
    content: () => printRef.current,
    documentTitle: `Master_Roll_${new Date().toISOString().slice(0,10)}`,
  });

  return (
    <div className="min-h-screen p-6 bg-gray-50">
      <div className="mx-auto max-w-7xl">
        <h1 className="mb-6 text-3xl font-bold text-center text-blue-900">MASTER ROLL / PAYROLL</h1>

        {/* Add Employee */}
        <div className="flex flex-wrap gap-4 p-4 mb-6 bg-white rounded-lg shadow">
          <input type="text" placeholder="Employee Name" value={newEmployee.name}
            onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })}
            className="w-64 p-2 border rounded" />
          <input type="number" placeholder="Payroll No." value={newEmployee.payRollNo}
            onChange={(e) => setNewEmployee({ ...newEmployee, payRollNo: e.target.value })}
            className="w-32 p-2 border rounded" />
          <input type="number" placeholder="Basic Pay" value={newEmployee.basicPay}
            onChange={(e) => setNewEmployee({ ...newEmployee, basicPay: e.target.value })}
            className="w-40 p-2 border rounded" />
          <button onClick={addEmployee} className="px-6 py-2 text-white bg-green-600 rounded hover:bg-green-700">
            Add Employee
          </button>
        </div>

        {/* Export Buttons */}
        <div className="flex gap-4 mb-6">
          <button onClick={exportToExcel} className="px-6 py-2 text-white rounded bg-emerald-600 hover:bg-emerald-700">
            📊 Export to Excel
          </button>
          <button onClick={handlePrint} className="px-6 py-2 text-white bg-red-600 rounded hover:bg-red-700">
            📄 Print / Save as PDF
          </button>
        </div>

        {/* Printable Area */}
        <div ref={printRef} className="p-8 overflow-x-auto bg-white rounded-lg shadow">
          <h2 className="mb-6 text-2xl font-bold text-center">MASTER ROLL - {new Date().toLocaleString('en-KE', { month: 'long', year: 'numeric' })}</h2>

          <table className="min-w-full text-sm border border-collapse border-gray-400">
            <thead>
              <tr className="text-white bg-blue-700">
                <th className="p-2 border">NAME</th>
                <th className="p-2 border">PAY ROLL NO.</th>
                {/* 31 Days */}
                {Array.from({ length: 31 }, (_, i) => (
                  <th key={i + 1} className="p-1 text-xs border">{i + 1}</th>
                ))}
                <th className="p-2 border">TOTAL DAYS</th>
                <th className="p-2 border">ABSENT</th>
                <th className="p-2 border">BASIC PAY</th>
                <th className="p-2 border">GROSS PAY</th>
                <th className="p-2 border">TAX CHARGE</th>
                <th className="p-2 border">PERS RELIEF</th>
                <th className="p-2 border">TAX DEDUCT</th>
                <th className="p-2 border">N.S.F</th>
                <th className="p-2 border">SERVIVE CHARG</th>
                <th className="p-2 border">S.H.I.F</th>
                <th className="p-2 border">HOUSING LEVY</th>
                <th className="p-2 border">UNION DUE</th>
                <th className="p-2 border">LOAN ADVANCE</th>
                <th className="p-2 border">TOTAL DEDUCTION</th>
                <th className="p-2 border">NET PAY</th>
              </tr>
            </thead>
            <tbody>
              {employees.map(emp => {
                const calc = calculateEmployee(emp);
                return (
                  <tr key={emp.id}>
                    <td className="p-2 font-medium border">{emp.name}</td>
                    <td className="p-2 text-center border">{emp.payRollNo}</td>
                    {emp.attendance.slice(1).map((present, idx) => (
                      <td key={idx} className="p-1 text-lg text-center border">
                        {present ? '✓' : '✕'}
                      </td>
                    ))}
                    <td className="p-2 font-medium text-center border">{calc.daysWorked}</td>
                    <td className="p-2 text-center text-red-600 border">{31 - calc.daysWorked}</td>
                    <td className="p-2 text-right border">{emp.basicPay}</td>
                    <td className="p-2 font-medium text-right border">{calc.grossPay}</td>
                    <td className="p-2 text-right border">{emp.taxCharge}</td>
                    <td className="p-2 text-right border">{emp.monthPersRelief}</td>
                    <td className="p-2 text-right border">{emp.taxDeduct}</td>
                    <td className="p-2 text-right border">{emp.nsf}</td>
                    <td className="p-2 text-right border">{emp.serviveCharg}</td>
                    <td className="p-2 text-right border">{emp.shif}</td>
                    <td className="p-2 text-right border">{emp.housingLevy}</td>
                    <td className="p-2 text-right border">{emp.unionDue}</td>
                    <td className="p-2 text-right border">{emp.loanAdvance}</td>
                    <td className="p-2 font-medium text-right border">{calc.totalDeduction}</td>
                    <td className="p-2 font-bold text-right text-green-700 border">{calc.netPay}</td>
                  </tr>
                );
              })}

              {/* Totals Row */}
              <tr className="font-bold bg-gray-100">
                <td className="p-2 border">TOTALS</td>
                <td className="p-2 border"></td>
                {Array(31).fill('').map((_, i) => <td key={i} className="p-1 border"></td>)}
                <td className="p-2 text-center border">{totals.daysWorked}</td>
                <td className="p-2 text-center border">{31 * employees.length - totals.daysWorked}</td>
                <td className="p-2 text-right border">{totals.basicPay}</td>
                <td className="p-2 text-right border">{totals.grossPay}</td>
                <td className="p-2 border"></td>
                <td className="p-2 border"></td>
                <td className="p-2 border"></td>
                <td className="p-2 border"></td>
                <td className="p-2 border"></td>
                <td className="p-2 border"></td>
                <td className="p-2 border"></td>
                <td className="p-2 border"></td>
                <td className="p-2 border"></td>
                <td className="p-2 text-right border">{totals.totalDeduction}</td>
                <td className="p-2 font-bold text-right border">{totals.netPay}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Editable Controls */}
        <div className="mt-10">
          <h2 className="mb-4 text-xl font-semibold">Edit Attendance & Values</h2>
          {employees.map(emp => (
            <div key={emp.id} className="p-4 mb-8 bg-white border rounded-lg">
              <div className="flex items-center justify-between mb-3">
                <input
                  type="text"
                  value={emp.name}
                  onChange={(e) => updateEmployee(emp.id, 'name', e.target.value)}
                  className="p-1 text-lg font-bold border w-80"
                />
                <button onClick={() => removeEmployee(emp.id)} className="text-red-600 hover:underline">Remove</button>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label>Basic Pay (KSh):</label>
                  <input type="number" value={emp.basicPay} onChange={(e) => updateEmployee(emp.id, 'basicPay', e.target.value)} className="w-full p-2 border" />
                </div>
                {/* Add more deduction fields as needed */}
              </div>

              {/* 30-Day Calendar */}
              <div>
                <p className="mb-2 font-medium">Mark Attendance (Click to toggle):</p>
                <div className="grid grid-cols-10 gap-2">
                  {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
                    <button
                      key={day}
                      onClick={() => toggleAttendance(emp.id, day)}
                      className={`p-3 border rounded text-center text-sm font-medium transition ${emp.attendance[day] ? 'bg-green-100 border-green-500' : 'bg-red-100 border-red-500'}`}
                    >
                      {day}<br />{emp.attendance[day] ? '✓' : '✕'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Payroll;