// src/components/PrintButton.jsx
import React from 'react';
import { Printer } from 'lucide-react';

const PrintButton = ({ 
  contentRef, 
  title = "Report", 
  className = "",
  children 
}) => {

  const handlePrint = () => {
    if (!contentRef?.current) {
      window.print();
      return;
    }

    const printContent = contentRef.current;
    const originalContent = document.body.innerHTML;

    // Create clean print version
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${title}</title>
          <style>
            body { 
              font-family: 'Segoe UI', Arial, sans-serif; 
              padding: 20px;
              color: #1f2937;
            }
            table { 
              width: 100%; 
              border-collapse: collapse; 
              margin: 20px 0;
            }
            th, td { 
              border: 1px solid #d1d5db; 
              padding: 12px; 
              text-align: left;
            }
            th { 
              background-color: #f3f4f6; 
            }
            .no-print { display: none !important; }
            @media print {
              .no-print { display: none !important; }
            }
          </style>
        </head>
        <body>
          <h1 style="text-align: center; color: #166534;">${title}</h1>
          ${printContent.outerHTML}
        </body>
      </html>
    `);

    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
    }, 500);
  };

  return (
    <button
      onClick={handlePrint}
      className={`flex items-center gap-2 px-5 py-3 bg-white border border-green-200 hover:border-green-600 rounded-2xl text-green-700 hover:text-green-800 transition ${className}`}
    >
      <Printer size={18} />
      {children || "Print Report"}
    </button>
  );
};

export default PrintButton;