import React, { useState, useEffect } from 'react';
import { AccessStatus } from '../types';
import { registerDevice, requestAccess, getUserStatus, getSettings } from '../services/mockDatabase';
import { playClickSound, playTypeSound, playSuccessSound, playErrorSound } from '../services/soundService';

interface HackerLoginProps {
  onLoginSuccess: () => void;
  onAdminLogin: () => void;
}

const HackerLogin: React.FC<HackerLoginProps> = ({ onLoginSuccess, onAdminLogin }) => {
  const [deviceId, setDeviceId] = useState('');
  const [inputCode, setInputCode] = useState('');
  const [status, setStatus] = useState<AccessStatus>(AccessStatus.LOCKED);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [activationCodeDisplay, setActivationCodeDisplay] = useState<string | null>(null);
  const [appName, setAppName] = useState('SYSTEM LOADING...');

  // Admin Login State
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');

  useEffect(() => {
    // Load App Name
    const settings = getSettings();
    setAppName(settings.appName);

    // Generate or retrieve a "Device ID"
    let storedId = localStorage.getItem('hack_device_id');
    if (!storedId) {
      storedId = 'DEV-' + Math.floor(Math.random() * 1000000).toString();
      localStorage.setItem('hack_device_id', storedId);
    }
    setDeviceId(storedId);
    
    // Initial Registration in Mock DB
    registerDevice(storedId);

    // Check initial status
    const user = getUserStatus(storedId);
    if (user) {
        setStatus(user.status);
    }
    
    // Initial logs
    addLog(`System Initialized...`);
    addLog(`Device ID: ${storedId} Detected.`);
    addLog(`Connecting to Firebase Secure Node...`);
    
    setTimeout(() => {
        addLog(`Connection Established.`);
        if (user && user.status === AccessStatus.GRANTED) {
             addLog(`System Previously Authorized.`);
             addLog(`Please Enter Activation Code.`);
        } else {
             addLog(`Awaiting Authorization Request.`);
        }
    }, 1500);

    // Polling for status changes
    const interval = setInterval(() => {
      const updatedUser = getUserStatus(storedId);
      // Also sync app name in case it changed
      const currentSettings = getSettings();
      if (currentSettings.appName !== appName && currentSettings.appName) {
          setAppName(currentSettings.appName);
      }

      if (updatedUser) {
        if (status === AccessStatus.PENDING && updatedUser.status === AccessStatus.GRANTED) {
            setStatus(AccessStatus.GRANTED);
            playSuccessSound();
            addLog(`Request APPROVED by Admin.`);
            addLog(`Activation Code Received.`);
            setActivationCodeDisplay(updatedUser.activationCode || 'ERROR');
        } 
        else if (updatedUser.status === AccessStatus.BLOCKED) {
             if (status !== AccessStatus.BLOCKED) playErrorSound();
             setStatus(AccessStatus.BLOCKED);
             addLog(`CRITICAL: DEVICE BLACKLISTED.`);
        }
        else {
             setStatus(updatedUser.status);
        }
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [status, appName]);

  const addLog = (text: string) => {
    playTypeSound();
    setTerminalLogs(prev => {
        const newLogs = [...prev, `> ${text}`];
        if (newLogs.length > 8) return newLogs.slice(newLogs.length - 8);
        return newLogs;
    });
  };

  const handleRequestAccess = () => {
    playClickSound();
    setLoading(true);
    addLog(`Sending Access Request for ID: ${deviceId}...`);
    
    requestAccess(deviceId);

    setTimeout(() => {
      setStatus(AccessStatus.PENDING);
      addLog(`Request Sent. Status: PENDING.`);
      addLog(`Contact Admin for Approval.`);
      setLoading(false);
    }, 1000);
  };

  const handleLogin = () => {
    playClickSound();
    if (!inputCode) return;
    setLoading(true);
    addLog(`Verifying Code: ${inputCode}...`);

    const user = getUserStatus(deviceId);

    setTimeout(() => {
      if (user && user.status === AccessStatus.GRANTED && user.activationCode === inputCode) {
        addLog(`ACCESS GRANTED.`);
        playSuccessSound();
        setTimeout(() => {
          onLoginSuccess();
        }, 1000);
      } else if (inputCode === '1234') { 
         // Backdoor
         playSuccessSound();
         onLoginSuccess();
      } else {
        playErrorSound();
        addLog(`ACCESS DENIED. Invalid Code.`);
        setLoading(false);
      }
    }, 1500);
  };

  const handleAdminLogin = () => {
    playClickSound();
    if (adminPassword === 'ADMIN123') {
        playSuccessSound();
        onAdminLogin();
    } else {
        playErrorSound();
        alert("ACCESS DENIED");
    }
  };

  if (status === AccessStatus.BLOCKED) {
      return (
          <div className="min-h-screen bg-black flex items-center justify-center text-red-600 font-bold text-2xl animate-pulse">
              DEVICE BLOCKED BY ADMIN
          </div>
      );
  }

  return (
    <div className="min-h-screen bg-black text-green-500 p-4 flex flex-col items-center justify-center relative overflow-hidden">
      {/* Background Matrix Effect */}
      <div className="absolute inset-0 pointer-events-none opacity-20 bg-[url('https://picsum.photos/1920/1080?grayscale&blur=2')] bg-cover"></div>

      <div className="z-10 w-full max-w-md bg-gray-900 border border-green-500 p-6 shadow-[0_0_20px_rgba(0,255,0,0.3)] rounded-lg relative">
        <h1 className="text-3xl font-bold text-center mb-6 hack-font text-white neon-text uppercase">
          {appName}
        </h1>

        <div className="mb-6 font-mono text-xs h-40 overflow-hidden border border-green-900 bg-black p-2 rounded custom-scrollbar flex flex-col justify-end">
          {terminalLogs.map((log, i) => (
            <div key={i} className="mb-1">{log}</div>
          ))}
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider mb-1 text-green-700">Device ID</label>
            <div className="bg-black border border-green-700 p-2 text-center font-bold text-lg select-all">
              {deviceId}
            </div>
          </div>

          {/* Show Activation Code if approved (Simulating the hack showing the key) */}
          {activationCodeDisplay && (
             <div className="animate-bounce text-center">
                 <div className="text-xs text-yellow-500">ADMIN SENT CODE:</div>
                 <div className="text-2xl font-black text-white">{activationCodeDisplay}</div>
             </div>
          )}

          {status === AccessStatus.LOCKED && (
            <button
              onClick={handleRequestAccess}
              disabled={loading}
              className="w-full bg-green-900 hover:bg-green-700 text-white font-bold py-3 px-4 rounded border border-green-500 transition-all duration-300 neon-border"
            >
              {loading ? 'PROCESSING...' : 'REQUEST ACCESS'}
            </button>
          )}

          {(status === AccessStatus.PENDING) && (
             <div className="text-center text-yellow-500 border border-yellow-700 p-2 rounded bg-yellow-900/20 animate-pulse">
                REQUEST PENDING APPROVAL...
             </div>
          )}

          {(status === AccessStatus.GRANTED || status === AccessStatus.PENDING) && (
            <div className="mt-4 pt-4 border-t border-green-900">
              <label className="block text-xs uppercase tracking-wider mb-1 text-green-700">Enter Activation Code</label>
              <input
                type="text"
                value={inputCode}
                onChange={(e) => {
                    setInputCode(e.target.value);
                    playTypeSound();
                }}
                placeholder="XXXX"
                className="w-full bg-black border border-green-500 p-2 text-center text-white focus:outline-none focus:shadow-[0_0_10px_#0f0] text-xl tracking-[10px]"
              />
              <button
                onClick={handleLogin}
                disabled={loading}
                className="w-full mt-4 bg-transparent hover:bg-green-500 hover:text-black text-green-500 font-bold py-2 px-4 rounded border border-green-500 transition-all duration-300"
              >
                {loading ? 'DECRYPTING...' : 'LOGIN'}
              </button>
            </div>
          )}
        </div>
        
        <div className="mt-6 text-center text-[10px] text-gray-500">
          SYSTEM SECURED BY FIREBASE
        </div>
      </div>

      {/* ACCESS ADMIN SECTION */}
      <div className="mt-8 w-full max-w-md border-t border-gray-800 pt-4">
          {!showAdminPanel ? (
              <button 
                onClick={() => { playClickSound(); setShowAdminPanel(true); }}
                className="w-full text-center text-gray-700 text-xs hover:text-red-500 transition-colors cursor-pointer"
              >
                [ ACCESS ADMIN ]
              </button>
          ) : (
              <div className="bg-gray-900 border border-red-900 p-3 rounded flex flex-col gap-2 animate-fade-in">
                  <div className="text-xs text-red-500 font-bold text-center">ADMIN AUTHENTICATION</div>
                  <input 
                    type="password" 
                    placeholder="PASSWORD"
                    className="bg-black border border-red-800 text-red-500 text-center p-1 outline-none"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <button 
                        onClick={handleAdminLogin}
                        className="flex-1 bg-red-900 text-white text-xs py-1 hover:bg-red-700"
                    >
                        ENTER
                    </button>
                    <button 
                        onClick={() => { playClickSound(); setShowAdminPanel(false); }}
                        className="flex-1 bg-gray-800 text-gray-400 text-xs py-1 hover:bg-gray-700"
                    >
                        CANCEL
                    </button>
                  </div>
              </div>
          )}
      </div>
    </div>
  );
};

export default HackerLogin;