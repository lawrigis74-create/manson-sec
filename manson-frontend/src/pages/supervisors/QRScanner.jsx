// src/pages/supervisors/QRScanner.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { useNavigate } from 'react-router-dom';

const QRScanner = () => {
  const navigate = useNavigate();
  const [scanResult, setScanResult] = useState(null);
  const [isScanning, setIsScanning] = useState(true);
  const [error, setError] = useState('');
  const scannerRef = useRef(null);

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      "reader",
      { 
        fps: 10, 
        qrbox: { width: 250, height: 250 },
        rememberLastUsedCamera: true
      },
      false
    );

    scannerRef.current = scanner;

    scanner.render((decodedText) => {
      try {
        const data = JSON.parse(decodedText);
        
        if (data.type === "guard_checklist_approval") {
          setScanResult(data);
          setIsScanning(false);
          scanner.clear();
          approveChecklist(data);
        } else {
          setError("Invalid QR Code. Please scan a valid checklist QR.");
        }
      } catch (err) {
        setError("Invalid QR Code format.");
      }
    }, (error) => {
      // Ignore camera permission or scanning errors
    });

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear();
      }
    };
  }, []);

  const approveChecklist = async (data) => {
    console.log("✅ Checklist Approved:", data);
    alert(`✅ Patrol ${data.patrolId} has been approved!`);
    setTimeout(() => navigate('/supervisor-patrol'), 2000);
  };

  const restartScanner = () => {
    setScanResult(null);
    setError('');
    setIsScanning(true);
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-[#f6f8f7] p-6 text-green-800">
      <div className="max-w-2xl mx-auto">
        <div className="p-8 bg-white shadow-lg rounded-3xl">
          <h1 className="mb-8 text-3xl font-bold text-center text-green-800">
            Supervisor QR Scanner
          </h1>

          <div className="mb-6 text-center">
            <p className="text-lg text-green-700">Scan Guard's Checklist QR Code</p>
          </div>

          {isScanning && (
            <div 
              id="reader" 
              className="mx-auto overflow-hidden border-4 border-green-200 rounded-2xl"
            ></div>
          )}

          {scanResult && (
            <div className="py-10 text-center border border-green-200 bg-green-50 rounded-3xl">
              <div className="mb-6 text-6xl">✅</div>
              <h2 className="mb-2 text-2xl font-semibold text-green-800">
                Checklist Approved!
              </h2>
              <p className="text-green-700">
                Patrol ID: <strong className="text-green-800">{scanResult.patrolId}</strong>
              </p>
              <button 
                onClick={restartScanner}
                className="px-8 py-3 mt-8 text-white transition-colors bg-green-700 rounded-2xl hover:bg-green-800"
              >
                Scan Another
              </button>
            </div>
          )}

          {error && (
            <div className="p-4 text-center text-red-700 bg-red-100 rounded-2xl">
              {error}
              <button 
                onClick={restartScanner} 
                className="ml-4 underline hover:text-red-800"
              >
                Try Again
              </button>
            </div>
          )}

          <button
            onClick={() => navigate('/supervisor-patrol')}
            className="w-full py-4 mt-8 text-lg font-medium text-green-700 transition-colors border border-green-200 hover:bg-green-50 hover:text-green-800 rounded-2xl"
          >
            Back to Supervisor Patrol
          </button>
        </div>
      </div>
    </div>
  );
};

export default QRScanner;