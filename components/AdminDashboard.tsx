import React, { useState, useEffect } from 'react';
import { UserData, AccessStatus } from '../types';
import { getAllUsers, approveUser, changeUserStatus, getSettings, updateSettings } from '../services/mockDatabase';
import { playClickSound, playSuccessSound, playErrorSound } from '../services/soundService';

interface AdminDashboardProps {
  onLogout: () => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ onLogout }) => {
  const [users, setUsers] = useState<UserData[]>([]);
  const [activeTab, setActiveTab] = useState<'REQUESTS' | 'USERS' | 'SETTINGS'>('REQUESTS');
  const [gameUrl, setGameUrl] = useState('');
  const [appName, setAppName] = useState('');
  const [notification, setNotification] = useState('');

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 2000); // Poll for new requests
    return () => clearInterval(interval);
  }, []);

  const loadData = () => {
    setUsers(getAllUsers());
    const settings = getSettings();
    // Only set inputs if not currently editing
    if (!document.activeElement?.id?.includes('Input')) {
        setGameUrl(settings.gameUrl);
        setAppName(settings.appName);
    }
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 3000);
  };

  const handleTabChange = (tab: 'REQUESTS' | 'USERS' | 'SETTINGS') => {
    playClickSound();
    setActiveTab(tab);
  };

  const handleApprove = (deviceId: string) => {
    playSuccessSound();
    const code = approveUser(deviceId);
    showNotification(`User Approved! Code generated: ${code}`);
    loadData();
  };

  const handleBlock = (deviceId: string) => {
    playErrorSound();
    changeUserStatus(deviceId, AccessStatus.BLOCKED);
    showNotification(`Device ${deviceId} BLOCKED.`);
    loadData();
  };

  const handleUnblock = (deviceId: string) => {
    playClickSound();
    changeUserStatus(deviceId, AccessStatus.LOCKED); // Reset to locked
    showNotification(`Device ${deviceId} Unblocked.`);
    loadData();
  };

  const handleSaveSettings = () => {
    playSuccessSound();
    updateSettings({ gameUrl, appName });
    showNotification('System Configuration Updated Successfully.');
  };

  const pendingUsers = users.filter(u => u.status === AccessStatus.PENDING);
  const activeUsers = users.filter(u => u.status === AccessStatus.GRANTED);
  const blockedUsers = users.filter(u => u.status === AccessStatus.BLOCKED);

  return (
    <div className="min-h-screen bg-gray-900 text-green-500 font-mono p-4">
      {/* Header */}
      <header className="flex justify-between items-center border-b border-green-700 pb-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold hack-font neon-text">ADMIN CONTROL PANEL</h1>
          <p className="text-xs text-green-700">SYSTEM: ROOT ACCESS GRANTED</p>
        </div>
        <button 
          onClick={() => { playClickSound(); onLogout(); }}
          className="bg-red-900/30 border border-red-500 text-red-500 px-4 py-2 hover:bg-red-900/50 transition"
        >
          LOGOUT
        </button>
      </header>

      {/* Tabs */}
      <div className="flex gap-4 mb-6 border-b border-gray-800">
        <button 
          onClick={() => handleTabChange('REQUESTS')}
          className={`pb-2 px-4 ${activeTab === 'REQUESTS' ? 'text-green-400 border-b-2 border-green-400' : 'text-gray-600'}`}
        >
          REQUESTS ({pendingUsers.length})
        </button>
        <button 
          onClick={() => handleTabChange('USERS')}
          className={`pb-2 px-4 ${activeTab === 'USERS' ? 'text-green-400 border-b-2 border-green-400' : 'text-gray-600'}`}
        >
          USERS ({activeUsers.length})
        </button>
        <button 
          onClick={() => handleTabChange('SETTINGS')}
          className={`pb-2 px-4 ${activeTab === 'SETTINGS' ? 'text-green-400 border-b-2 border-green-400' : 'text-gray-600'}`}
        >
          SETTINGS
        </button>
      </div>

      {/* Notification */}
      {notification && (
        <div className="fixed top-4 right-4 bg-green-900 text-white p-3 rounded border border-green-500 shadow-lg z-50 animate-bounce">
          {notification}
        </div>
      )}

      {/* Content */}
      <div className="bg-black border border-green-900 rounded p-4 min-h-[400px]">
        
        {/* REQUESTS TAB */}
        {activeTab === 'REQUESTS' && (
          <div>
            <h2 className="text-xl mb-4">PENDING APPROVALS</h2>
            {pendingUsers.length === 0 ? (
              <p className="text-gray-600 italic">No pending requests...</p>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-gray-500 border-b border-gray-800">
                    <th className="p-2">DEVICE ID</th>
                    <th className="p-2">TIME</th>
                    <th className="p-2">ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingUsers.map(user => (
                    <tr key={user.deviceId} className="border-b border-gray-900 hover:bg-green-900/10">
                      <td className="p-2 font-bold">{user.deviceId}</td>
                      <td className="p-2 text-xs text-gray-400">{new Date(user.requestTime).toLocaleTimeString()}</td>
                      <td className="p-2 flex gap-2">
                        <button 
                          onClick={() => handleApprove(user.deviceId)}
                          className="bg-green-700 text-black px-3 py-1 text-sm font-bold hover:bg-green-500"
                        >
                          ACCEPT
                        </button>
                        <button 
                          onClick={() => handleBlock(user.deviceId)}
                          className="bg-red-900 text-red-200 px-3 py-1 text-sm border border-red-700 hover:bg-red-800"
                        >
                          BLOCK
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* USERS TAB */}
        {activeTab === 'USERS' && (
          <div className="space-y-8">
            {/* Active */}
            <div>
              <h2 className="text-xl mb-4 text-green-300">ACTIVE USERS</h2>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-gray-500 border-b border-gray-800">
                    <th className="p-2">DEVICE ID</th>
                    <th className="p-2">CODE</th>
                    <th className="p-2">STATUS</th>
                    <th className="p-2">ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {activeUsers.map(user => (
                    <tr key={user.deviceId} className="border-b border-gray-900 hover:bg-green-900/10">
                      <td className="p-2">{user.deviceId}</td>
                      <td className="p-2 text-yellow-400 tracking-widest">{user.activationCode}</td>
                      <td className="p-2 text-green-600">ONLINE</td>
                      <td className="p-2">
                        <button 
                          onClick={() => handleBlock(user.deviceId)}
                          className="text-red-500 border border-red-500 px-2 py-1 text-xs hover:bg-red-500 hover:text-black"
                        >
                          BAN DEVICE
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Blocked */}
            <div>
              <h2 className="text-xl mb-4 text-red-500">BLOCKED DEVICES</h2>
              {blockedUsers.length === 0 ? <p className="text-gray-600 text-sm">System clean.</p> : (
                 <table className="w-full text-left border-collapse">
                 <tbody>
                   {blockedUsers.map(user => (
                     <tr key={user.deviceId} className="border-b border-red-900/30">
                       <td className="p-2 text-gray-500 decoration-line-through">{user.deviceId}</td>
                       <td className="p-2 text-red-500 font-bold">BANNED</td>
                       <td className="p-2">
                         <button 
                           onClick={() => handleUnblock(user.deviceId)}
                           className="text-green-500 hover:underline text-xs"
                         >
                           UNBLOCK
                         </button>
                       </td>
                     </tr>
                   ))}
                 </tbody>
               </table>
              )}
            </div>
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'SETTINGS' && (
          <div>
             <h2 className="text-xl mb-4">SYSTEM CONFIGURATION</h2>
             <div className="max-w-xl space-y-6">
                
                {/* APP NAME INPUT */}
                <div>
                   <label className="block text-sm text-gray-400 mb-2">APP DISPLAY NAME</label>
                   <input 
                      id="nameInput"
                      type="text" 
                      value={appName}
                      onChange={(e) => setAppName(e.target.value)}
                      className="w-full bg-gray-900 border border-green-700 p-2 text-white focus:border-green-400 outline-none font-bold text-lg"
                      placeholder="BOSS MURAD VIP"
                    />
                    <p className="mt-1 text-[10px] text-gray-500">
                      This name appears on the Login Screen and Game Overlay.
                    </p>
                </div>

                {/* GAME URL INPUT */}
                <div>
                    <label className="block text-sm text-gray-400 mb-2">TARGET GAME URL (IFRAME)</label>
                    <input 
                      id="urlInput"
                      type="text" 
                      value={gameUrl}
                      onChange={(e) => setGameUrl(e.target.value)}
                      className="w-full bg-gray-900 border border-green-700 p-2 text-white focus:border-green-400 outline-none"
                    />
                    <p className="mt-1 text-[10px] text-gray-500">
                      WARNING: Changing this URL will update the game frame for all connected users immediately.
                    </p>
                </div>

                <button 
                  onClick={handleSaveSettings}
                  className="bg-green-700 hover:bg-green-600 text-black font-bold px-8 py-3 w-full rounded neon-border"
                >
                  SAVE CONFIGURATION
                </button>
             </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default AdminDashboard;