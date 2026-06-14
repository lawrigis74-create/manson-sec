// src/components/AdvancedPrintMenu.jsx
import React, { useState } from 'react';
import { Printer, FileText, Download, ChevronDown } from 'lucide-react';

const AdvancedPrintMenu = ({ 
  activeTab, 
  printRefs = {}, 
  title = "Reports Center" 
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const handlePrint = (type) => {
    setIsOpen(false);
    
    let contentRef = null;

    if (type === 'current') {
      contentRef = printRefs.currentTab;
    } else if (type === 'overview') {
      contentRef = printRefs.overview;
    }

    if (!contentRef?.current) {
      window.print();
      return;
    }

    const printContent = contentRef.current;
    const printWindow = window.open('', '_blank');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${title} - ${activeTab}</title>
          <style>
            body { 
              font-family: Arial, Helvetica, sans-serif; 
              padding: 30px; 
              color: #1f2937; 
              line-height: 1.6;
            }
            h1 { 
              text-align: center; 
              color: #166534; 
              margin-bottom: 10px; 
            }
            .subtitle {
              text-align: center;
              color: #4b5563;
              margin-bottom: 30px;
            }
            .date {
              text-align: right;
              color: #6b7280;
              margin-bottom: 30px;
            }
            table { 
              width: 100%; 
              border-collapse: collapse; 
              margin: 20px 0; 
            }
            th, td { 
              border: 1px solid #9ca3af; 
              padding: 10px 12px; 
              text-align: left;
            }
            th { 
              background-color: #f3f4f6; 
              font-weight: 600;
            }
            .header {
              border-bottom: 3px solid #166534;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            @media print {
              button, .no-print { display: none !important; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${title}</h1>
            <p class="subtitle">${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Report</p>
            <p class="date">Generated on: ${new Date().toLocaleString()}</p>
          </div>
          ${printContent.outerHTML}
        </body>
      </html>
    `);

    printWindow.document.close();
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 800);
  };

  const menuItems = [
    { 
      label: "Print Current Tab", 
      icon: Printer, 
      action: () => handlePrint('current') 
    },
    { 
      label: "Print Overview", 
      icon: Printer, 
      action: () => handlePrint('overview') 
    },
    { 
      label: "Print All Reports", 
      icon: FileText, 
      action: () => window.print() 
    },
    { 
      label: "Export as PDF (Soon)", 
      icon: Download, 
      action: () => alert("PDF Export feature is coming soon!") 
    },
  ];

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-6 py-3 font-medium text-green-700 transition-all bg-white border border-green-200 shadow-sm hover:border-green-600 rounded-2xl hover:text-green-800"
      >
        <Printer size={18} />
        Print / Export
        <ChevronDown size={16} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 w-64 py-2 mt-2 bg-white border border-green-100 shadow-xl rounded-2xl">
          {menuItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <button
                key={index}
                onClick={item.action}
                className="flex items-center w-full gap-3 px-5 py-3 text-left text-green-800 transition-colors hover:bg-green-50 hover:text-green-700"
              >
                <Icon size={18} />
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdvancedPrintMenu;