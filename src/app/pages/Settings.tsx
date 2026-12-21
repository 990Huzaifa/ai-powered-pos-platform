import { Save, Database, Server, Mail, Shield, Bell } from "lucide-react";
import { useState } from "react";
import { API_URL, PLATFORM_DOMAIN } from "../utils";
import { apiJson } from "../utils/api";
import { buildEmailAddress } from "../utils/helper";

export default function Settings() {
  const [connectionPoolSize, setConnectionPoolSize] = useState("50");
  const [maxConcurrentProvisions, setMaxConcurrentProvisions] = useState("5");
  const [provisioningTimeout, setProvisioningTimeout] = useState("300");
  const [sessionTimeout, setSessionTimeout] = useState("60");
  const [password, setPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  const handleChangePassword = async () => {
    setPasswordError("");
    setPasswordSuccess("");

    if (!password.trim()) {
      setPasswordError("Please enter a password.");
      return;
    }

    setPasswordSaving(true);

    try {
      await apiJson("platform/users/change-password", {
        method: "POST",
        body: JSON.stringify({ password: password.trim() }),
      });

      setPasswordSuccess("Password changed successfully.");
      setPassword("");
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : "Failed to change password.");
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div>
        <h1 style={{ color: '#0a0a0a' }}>Platform Settings</h1>
        <p className="mt-1 text-sm" style={{ color: '#737373' }}>Configure global platform settings and preferences</p>
      </div>

      {/* API Configuration */}
      <div className="bg-white rounded-2xl p-6" style={{
        border: '1px solid rgba(0, 0, 0, 0.1)',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)'
      }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="size-10 rounded-xl flex items-center justify-center" style={{
            backgroundColor: 'rgba(0, 0, 0, 0.06)',
            color: '#0a0a0a'
          }}>
            <Server className="size-5" />
          </div>
          <div>
            <h2 style={{ color: '#0a0a0a' }}>API Configuration</h2>
            <p className="text-sm" style={{ color: '#737373' }}>Central base URL used by the app</p>
          </div>
        </div>

        <div>
          <label className="block text-sm mb-2" style={{ color: '#0a0a0a' }}>API Base URL</label>
          <input
            type="text"
            value={API_URL}
            disabled
            className="w-full px-4 py-2.5 rounded-xl text-sm cursor-not-allowed"
            style={{
              backgroundColor: '#f5f5f5',
              color: '#737373',
              border: '1px solid rgba(0, 0, 0, 0.1)'
            }}
          />
        </div>
      </div>

      {/* Change Password */}
      <div className="bg-white rounded-2xl p-6" style={{
        border: '1px solid rgba(0, 0, 0, 0.1)',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)'
      }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="size-10 rounded-xl flex items-center justify-center" style={{
            backgroundColor: 'rgba(0, 0, 0, 0.06)',
            color: '#0a0a0a'
          }}>
            <Shield className="size-5" />
          </div>
          <div>
            <h2 style={{ color: '#0a0a0a' }}>Change Password</h2>
            <p className="text-sm" style={{ color: '#737373' }}>Update your account password securely</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm mb-2" style={{ color: '#0a0a0a' }}>New Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter new password"
              className="w-full px-4 py-2.5 rounded-xl text-sm transition-all"
              style={{
                backgroundColor: 'white',
                color: '#0a0a0a',
                border: '1px solid rgba(0, 0, 0, 0.1)'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#0a0a0a';
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(0, 0, 0, 0.06)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'rgba(0, 0, 0, 0.1)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            />
          </div>

          {passwordError ? (
            <div className="rounded-2xl border px-4 py-3 text-sm" style={{ borderColor: 'rgba(248, 113, 113, 0.3)', color: '#B91C1C', backgroundColor: '#FEF2F2' }}>
              {passwordError}
            </div>
          ) : null}

          {passwordSuccess ? (
            <div className="rounded-2xl border px-4 py-3 text-sm" style={{ borderColor: 'rgba(52, 211, 153, 0.3)', color: '#15803D', backgroundColor: '#DCFCE7' }}>
              {passwordSuccess}
            </div>
          ) : null}

          <button
            type="button"
            onClick={handleChangePassword}
            disabled={passwordSaving}
            className="px-5 py-2.5 text-white rounded-xl font-medium text-sm transition-all disabled:cursor-not-allowed disabled:opacity-60"
            style={{ backgroundColor: '#0a0a0a' }}
            onMouseEnter={(e) => {
              if (!passwordSaving) {
                e.currentTarget.style.backgroundColor = '#8479D9';
                e.currentTarget.style.boxShadow = '0 8px 16px rgba(0, 0, 0, 0.25)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#0a0a0a';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            {passwordSaving ? 'Saving...' : 'Change Password'}
          </button>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex items-center justify-end gap-3 pt-6" style={{ borderTop: '1px solid rgba(0, 0, 0, 0.1)' }}>
        <button className="px-5 py-2.5 rounded-xl font-medium text-sm transition-all" style={{ color: '#737373' }} onMouseEnter={(e) => e.currentTarget.style.color = '#0a0a0a'} onMouseLeave={(e) => e.currentTarget.style.color = '#737373'}>
          Reset to Defaults
        </button>
        <button
          className="flex items-center gap-2 px-5 py-2.5 text-white rounded-xl font-medium text-sm transition-all"
          style={{ backgroundColor: '#0a0a0a' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#8479D9';
            e.currentTarget.style.boxShadow = '0 8px 16px rgba(0, 0, 0, 0.25)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = '#0a0a0a';
            e.currentTarget.style.boxShadow = 'none';
          }}
        >
          <Save className="size-4" />
          Save Settings
        </button>
      </div>
    </div>
  );
}
