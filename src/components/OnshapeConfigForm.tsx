import React, { useState, useEffect } from 'react';
import { Key, Link, Settings, AlertCircle, CheckCircle, HelpCircle, Eye, EyeOff } from 'lucide-react';
import { OnshapeCredentials, OnshapeDocumentInfo } from '../types';

interface OnshapeConfigFormProps {
  credentials: OnshapeCredentials;
  onCredentialsChange: (creds: OnshapeCredentials) => void;
  documentInfo: OnshapeDocumentInfo;
  onDocumentInfoChange: (info: OnshapeDocumentInfo) => void;
  simulatorMode: boolean;
  onSimulatorModeChange: (val: boolean) => void;
  onLoadAssembly: () => void;
  isAssemblyLoaded: boolean;
}

export default function OnshapeConfigForm({
  credentials,
  onCredentialsChange,
  documentInfo,
  onDocumentInfoChange,
  simulatorMode,
  onSimulatorModeChange,
  onLoadAssembly,
  isAssemblyLoaded
}: OnshapeConfigFormProps) {
  const [urlInput, setUrlInput] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [urlError, setUrlError] = useState('');

  // Hydrate URL input if documentInfo changes
  useEffect(() => {
    if (documentInfo.documentId && documentInfo.workspaceId && documentInfo.elementId && !urlInput) {
      setUrlInput(`https://cad.onshape.com/documents/${documentInfo.documentId}/w/${documentInfo.workspaceId}/e/${documentInfo.elementId}`);
    }
  }, [documentInfo]);

  // Parse pasted Onshape URL
  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setUrlInput(val);
    setUrlError('');

    if (!val.trim()) return;

    // Regex for: https://cad.onshape.com/documents/d1b6cdfb60882e36b8e6ca6f/w/9398ab7ce5c55b6a7ee7b198/e/85bd6be8ccbe469e32a68be0
    const regex = /\/documents\/([a-f0-9]+)\/w\/([a-f0-9]+)\/e\/([a-f0-9]+)/i;
    const match = val.match(regex);

    if (match) {
      const parsedInfo: OnshapeDocumentInfo = {
        documentId: match[1],
        workspaceId: match[2],
        elementId: match[3]
      };
      onDocumentInfoChange(parsedInfo);
    } else {
      // Check for version or microversion
      const versionRegex = /\/documents\/([a-f0-9]+)\/v\/([a-f0-9]+)\/e\/([a-f0-9]+)/i;
      const vMatch = val.match(versionRegex);
      if (vMatch) {
         setUrlError('Warning: Detected a fixed version URL. App requires a mutable Workspace URL (/w/ instead of /v/) to make copies and insert mates.');
         onDocumentInfoChange({
           documentId: vMatch[1],
           workspaceId: '', // no workspace, mutable operations will fail
           elementId: vMatch[3]
         });
      } else {
         setUrlError('Could not auto-parse Onshape URL. Ensure it follows the format: cad.onshape.com/documents/.../w/.../e/...');
      }
    }
  };

  const handleManualChange = (field: keyof OnshapeDocumentInfo, val: string) => {
    onDocumentInfoChange({
      ...documentInfo,
      [field]: val
    });
  };

  const handleCredChange = (field: keyof OnshapeCredentials, val: string) => {
    onCredentialsChange({
      ...credentials,
      [field]: val
    });
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-150">
        <h3 className="text-gray-900 font-bold flex items-center gap-2">
          <Settings className="w-5 h-5 text-[#1A73E8]" />
          Onshape Credentials & Assembly Source
        </h3>
        {/* Simulator mode status badge */}
        <div className="flex items-center gap-2.5">
          <span className="text-xs text-gray-500 font-medium cursor-pointer" onClick={() => onSimulatorModeChange(!simulatorMode)}>
            Simulator Sandbox
          </span>
          <button
            id="simulator-mode-toggle-btn"
            onClick={() => onSimulatorModeChange(!simulatorMode)}
            className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors focus:outline-none ${
              simulatorMode ? 'bg-[#1A73E8]' : 'bg-gray-300'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                simulatorMode ? 'translate-x-5.5' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="space-y-45">
        {/* Section: API Credentials */}
        {!simulatorMode && (
          <div className="bg-gray-50 border border-gray-200 p-4 rounded-lg space-y-3">
            <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-2">
              <Key className="w-3.5 h-3.5 text-gray-500" />
              Developer API Authorization Keys
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1" htmlFor="access-key-input">Access Key</label>
                <input
                  id="access-key-input"
                  type="text"
                  placeholder="Onshape Developer Access Key"
                  value={credentials.accessKey}
                  onChange={(e) => handleCredChange('accessKey', e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded px-2.5 py-1.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/10 focus:border-[#1A73E8] transition-all placeholder:text-gray-400"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-500 mb-1" htmlFor="secret-key-input">Secret Key</label>
                <div className="relative">
                  <input
                    id="secret-key-input"
                    type={showSecret ? 'text' : 'password'}
                    placeholder="Onshape Developer Secret Key"
                    value={credentials.secretKey}
                    onChange={(e) => handleCredChange('secretKey', e.target.value)}
                    className="w-full bg-white border border-gray-300 rounded pl-2.5 pr-10 py-1.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/10 focus:border-[#1A73E8] transition-all placeholder:text-gray-400"
                  />
                  <button
                    id="toggle-secret-visibility-btn"
                    onClick={() => setShowSecret(!showSecret)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
            <p className="text-[10.5px] text-gray-400 leading-normal">
              Keys are stored serverless inside your browser's private storage. These requests are proxied securely to Onshape servers.
            </p>
          </div>
        )}

        {simulatorMode && (
          <div className="bg-amber-50 border border-amber-200/60 p-4 rounded-lg">
            <div className="flex gap-2.5">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h5 className="font-bold text-amber-800 text-xs uppercase tracking-wider">Simulator Mode Sandbox Active</h5>
                <p className="text-xs text-amber-700/90 mt-1 leading-relaxed">
                  The app is currently configured in demo simulation mode. It mimics actual CAD studio duplication, mate creations, and parameter setting in real-time. Feel free to connect to see output logs!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Section: Assembly Identification */}
        <div className="space-y-3.5">
          <div>
            <label className="block text-xs text-gray-700 mb-1.5 font-semibold flex items-center gap-1.5" htmlFor="onshape-url-input">
              <Link className="w-3.5 h-3.5 text-[#1A73E8]" />
              Onshape CAD Assembly URL
            </label>
            <input
              id="onshape-url-input"
              type="text"
              placeholder="https://cad.onshape.com/documents/..."
              value={urlInput}
              onChange={handleUrlChange}
              className="w-full bg-white border border-gray-300 rounded px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/10 focus:border-[#1A73E8] transition-all placeholder:text-gray-400 shadow-xs"
            />
            {urlError && (
              <div className="flex items-center gap-1.5 mt-1.5 text-xs text-amber-600">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                <span>{urlError}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-gray-500 mb-0.5" htmlFor="manual-did-input">Document ID</label>
              <input
                id="manual-did-input"
                type="text"
                placeholder="Auto-parsed"
                value={documentInfo.documentId}
                onChange={(e) => handleManualChange('documentId', e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded px-2.5 py-1 text-xs text-gray-600 focus:outline-none focus:border-[#1A73E8]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-gray-500 mb-0.5" htmlFor="manual-wid-input">Workspace ID</label>
              <input
                id="manual-wid-input"
                type="text"
                placeholder="Auto-parsed"
                value={documentInfo.workspaceId}
                onChange={(e) => handleManualChange('workspaceId', e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded px-2.5 py-1 text-xs text-gray-600 focus:outline-none focus:border-[#1A73E8]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-gray-500 mb-0.5" htmlFor="manual-eid-input">Element ID (Assembly)</label>
              <input
                id="manual-eid-input"
                type="text"
                placeholder="Auto-parsed"
                value={documentInfo.elementId}
                onChange={(e) => handleManualChange('elementId', e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded px-2.5 py-1 text-xs text-gray-600 focus:outline-none focus:border-[#1A73E8]"
              />
            </div>
          </div>
        </div>

        {/* Action Button: Load Assembly */}
        <div className="pt-2 flex items-center justify-end">
          <button
            id="load-assembly-btn"
            onClick={onLoadAssembly}
            disabled={!simulatorMode && (!credentials.accessKey || !credentials.secretKey || !documentInfo.documentId)}
            className={`px-4.5 py-2 text-sm font-semibold rounded-lg shadow-xs transition-all duration-200 flex items-center gap-2 ${
              isAssemblyLoaded
                ? 'bg-[#E8F0FE] text-[#1A73E8] border border-blue-200 hover:bg-[#D2E3FC]'
                : 'bg-[#1A73E8] hover:bg-[#1557b0] text-white disabled:opacity-40 disabled:cursor-not-allowed'
            }`}
          >
            {isAssemblyLoaded ? (
              <>
                <CheckCircle className="w-4 h-4 text-[#1A73E8]" />
                Assembly Connected
              </>
            ) : (
              'Connect & Fetch Assembly'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
