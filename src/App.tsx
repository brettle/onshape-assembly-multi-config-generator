import React, { useState, useEffect } from 'react';
import { OnshapeCredentials, OnshapeDocumentInfo, OnshapeInstance, OnshapeMateFeature, AppLogEntry } from './types';
import OnshapeInstructions from './components/OnshapeInstructions';
import OnshapeConfigForm from './components/OnshapeConfigForm';
import OnshapeGeneratorControls from './components/OnshapeGeneratorControls';
import OnshapeLiveLogs from './components/OnshapeLiveLogs';
import { Settings, Play, RefreshCw, Cpu, Layers, AlertCircle, FileSpreadsheet, Box } from 'lucide-react';

// Central configuration for the Onshape API base. Change this if switching API versions or for Enterprise instances.
const ONSHAPE_API_BASE = 'https://cad.onshape.com/api/v16';

// Help helper to get dates/nonces
const getNowISOString = () => {
  const d = new Date();
  return d.toISOString();
};


// Proxy helper to direct requests through server-to-server middleware with secure server-side signing
async function fetchFromProxy(
  targetUrl: string,
  method: string,
  contentType: string,
  creds: OnshapeCredentials,
  body?: any
): Promise<Response> {
  return fetch('/api/onshape-proxy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      targetUrl,
      method,
      contentType,
      creds,
      body: body || null
    })
  });
}

// Global cached localStorage keys
const STORAGE_CREDS = 'onshape_creds';
const STORAGE_DOC = 'onshape_doc_info';
const STORAGE_SIMULATOR = 'onshape_simulator';

export default function App() {
  // Credentials
  const [credentials, setCredentials] = useState<OnshapeCredentials>({ accessKey: '', secretKey: '' });
  // Target Document information
  const [documentInfo, setDocumentInfo] = useState<OnshapeDocumentInfo>({ documentId: '', workspaceId: '', elementId: '' });
  // Toggles
  const [simulatorMode, setSimulatorMode] = useState<boolean>(true);
  const [isAssemblyLoaded, setIsAssemblyLoaded] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorStatus, setErrorStatus] = useState<string>('');

  // Loaded Assembly definitions
  const [assemblyInstances, setAssemblyInstances] = useState<OnshapeInstance[]>([]);
  const [assemblyMates, setAssemblyMates] = useState<OnshapeMateFeature[]>([]);

  // Logs
  const [logs, setLogs] = useState<AppLogEntry[]>([]);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [totalSteps, setTotalSteps] = useState<number>(0);

  // Load configuration from localStorage on startup
  useEffect(() => {
    try {
      const cachedCreds = localStorage.getItem(STORAGE_CREDS);
      if (cachedCreds) setCredentials(JSON.parse(cachedCreds));

      const cachedDoc = localStorage.getItem(STORAGE_DOC);
      if (cachedDoc) setDocumentInfo(JSON.parse(cachedDoc));

      const cachedSim = localStorage.getItem(STORAGE_SIMULATOR);
      if (cachedSim !== null) setSimulatorMode(JSON.parse(cachedSim));
    } catch (e) {
      console.error('Error restoring state from localStorage', e);
    }
  }, []);

  // Save changes to localStorage
  const handleCredentialsChange = (creds: OnshapeCredentials) => {
    setCredentials(creds);
    localStorage.setItem(STORAGE_CREDS, JSON.stringify(creds));
  };

  const handleDocumentInfoChange = (info: OnshapeDocumentInfo) => {
    setDocumentInfo(info);
    localStorage.setItem(STORAGE_DOC, JSON.stringify(info));
    setIsAssemblyLoaded(false); // Reset loaded state
  };

  const handleSimulatorModeChange = (val: boolean) => {
    setSimulatorMode(val);
    localStorage.setItem(STORAGE_SIMULATOR, JSON.stringify(val));
    setIsAssemblyLoaded(false); // Reset loaded state
    addLog('info', `Switched mode to ${val ? 'Simulator (DEMO)' : 'Live Onshape REST API'}`);
  };

  // Add logs helper
  const addLog = (type: AppLogEntry['type'], message: string, step?: number) => {
    const timestamp = new Date().toLocaleTimeString(undefined, { hour12: false });
    setLogs(prev => [...prev, { timestamp, type, message, step }]);
  };

  const clearLogs = () => {
    setLogs([]);
  };

  // Connects to Onshape to fetch active Assembly Definition
  const handleLoadAssembly = async () => {
    setErrorStatus('');
    setIsAssemblyLoaded(false);
    addLog('info', 'Initiating Assembly Fetch request...');

    if (simulatorMode) {
      addLog('info', 'Running in Simulator Mode. Emulating Onshape API response...');
      setTimeout(() => {
        // Build mock instances representing a chain link structure
        const mockInstances: OnshapeInstance[] = [
          {
            id: 'M_Spacer_A',
            name: 'Chain Segment Boxy <1>',
            type: 'Part',
            elementId: 'elements_partstudio_boxy123',
            partId: 'JHD_segment_boxy',
            configuration: 'index=1; wall_thickness=5mm',
            documentId: documentInfo.documentId || 'doc_mock_123',
            workspaceId: documentInfo.workspaceId || 'workspace_mock_ref'
          },
          {
            id: 'M_Spacer_B',
            name: 'Chain Segment Boxy <2>',
            type: 'Part',
            elementId: 'elements_partstudio_boxy123',
            partId: 'JHD_segment_boxy',
            configuration: 'index=2; wall_thickness=5mm',
            documentId: documentInfo.documentId || 'doc_mock_123',
            workspaceId: documentInfo.workspaceId || 'workspace_mock_ref'
          },
          {
            id: 'M_Ground_Anchor',
            name: 'Base Ground Anchor <1>',
            type: 'Part',
            elementId: 'elements_partstudio_anchor456',
            partId: 'JHD_anchor',
            configuration: 'default',
            documentId: documentInfo.documentId || 'doc_mock_123',
            workspaceId: documentInfo.workspaceId || 'workspace_mock_ref'
          }
        ];

        // Build mock mates
        const mockMates: OnshapeMateFeature[] = [
          {
            id: 'FMate_Segment_Connect',
            name: 'Fastened Chain-to-Chain 1',
            featureType: 'mate',
            parameters: [
              { parameterId: 'mateType', value: 'FASTENED' },
              {
                parameterId: 'matedEntities',
                value: [
                  { occurrence: ['M_Spacer_A'], mateConnectorId: 'connector_male' },
                  { occurrence: ['M_Spacer_B'], mateConnectorId: 'connector_female' }
                ]
              }
            ]
          },
          {
            id: 'FMate_Anchor_Connect',
            name: 'Anchor Base Hook',
            featureType: 'mate',
            parameters: [
              { parameterId: 'mateType', value: 'FASTENED' },
              {
                parameterId: 'matedEntities',
                value: [
                  { occurrence: ['M_Ground_Anchor'] },
                  { occurrence: ['M_Spacer_A'] }
                ]
              }
            ]
          }
        ];

        setAssemblyInstances(mockInstances);
        setAssemblyMates(mockMates);
        setIsAssemblyLoaded(true);
        addLog('success', `Found ${mockInstances.length} instances in assembly draft.`);
        addLog('success', `Found ${mockMates.length} assembly mates successfully.`);
        addLog('info', 'Automation variables populated: Select first 2 seeds to configure mate chains!');
      }, 800);
      return;
    }

    // Real API fetch flow
    if (!credentials.accessKey || !credentials.secretKey) {
      setErrorStatus('Error: Missing Onshape Credentials (Access / Secret Key).');
      addLog('error', 'Fetching cancelled: Missing developer credentials.');
      return;
    }

    if (!documentInfo.documentId || !documentInfo.workspaceId || !documentInfo.elementId) {
      setErrorStatus('Error: Invalid Document/Workspace/Element IDs.');
      addLog('error', 'Fetching cancelled: Complete the target URLs / parsed parameters.');
      return;
    }

    try {
      const targetUrl = `${ONSHAPE_API_BASE}/assemblies/d/${documentInfo.documentId}/w/${documentInfo.workspaceId}/e/${documentInfo.elementId}?includeMateFeatures=true&includeMateConnectors=true&includeNonSolids=true`;
      const featuresUrl = `${ONSHAPE_API_BASE}/assemblies/d/${documentInfo.documentId}/w/${documentInfo.workspaceId}/e/${documentInfo.elementId}/features`;
      
      addLog('info', 'Calling Onshape server to fetch assembly and features definition...');
      
      const [response, featuresResponse] = await Promise.all([
        fetchFromProxy(targetUrl, 'GET', '', credentials),
        fetchFromProxy(featuresUrl, 'GET', '', credentials)
      ]);

      if (!response.ok) {
        throw new Error(`Assembly HTTP Error status ${response.status}: ${response.statusText}`);
      }
      if (!featuresResponse.ok) {
        throw new Error(`Features HTTP Error status ${featuresResponse.status}: ${featuresResponse.statusText}`);
      }

      const [data, featuresData] = await Promise.all([
        response.json(),
        featuresResponse.json()
      ]);

      addLog('success', 'Assembly and features definitions parsed successfully!');

      // Extract instances
      const instancesList = data.rootAssembly?.instances || [];
      const matesList = featuresData.features?.filter((f: any) => f.featureType === 'mate') || [];

      // Map to OnshapeInstance types
      const mappedInstances: OnshapeInstance[] = instancesList.map((inst: any) => ({
        id: inst.id,
        name: inst.name || 'Unnamed',
        type: inst.type || 'Part',
        elementId: inst.elementId,
        partId: inst.partId || '',
        configuration: inst.configuration || '',
        documentId: inst.documentId,
        workspaceId: inst.workspaceId
      }));

      // Map mates (preserving all feature properties, e.g. for expressions)
      const mappedMates: OnshapeMateFeature[] = matesList.map((mate: any) => ({
        ...mate,
        id: mate.id,
        name: mate.name || 'Mate',
        featureType: mate.featureType || 'mate',
        parameters: mate.parameters || []
      }));

      setAssemblyInstances(mappedInstances);
      setAssemblyMates(mappedMates);
      setIsAssemblyLoaded(true);

      addLog('success', `Fetched ${mappedInstances.length} parts/instances inside target assembly tab.`);
      addLog('success', `Detected ${mappedMates.length} mate relations available from /features.`);
    } catch (e: any) {
      console.error(e);
      setErrorStatus(`API Request Failed: ${e.message || e}`);
      addLog('error', `Failed to load Onshape assembly definition or features. Error: ${e.message || e}`);
    }
  };

  // Main generator orchestration script
  const handleGenerateChain = async (params: {
    instance1Id: string;
    instance2Id: string;
    totalInstances: number;
    paramName: string;
  }) => {
    setIsGenerating(true);
    setLogs([]); // Reset log console
    
    const { instance1Id, instance2Id, totalInstances, paramName } = params;
    const stepsToRun = Math.max(0, totalInstances - 2);
    setTotalSteps(stepsToRun);
    setCurrentStep(0);

    addLog('info', `Starting Segment Generation array on parameter "${paramName}"`);
    addLog('info', `Seed 1: ${instance1Id} | Seed 2: ${instance2Id}`);
    addLog('info', `Total goal array size: ${totalInstances} | Spawning ${stepsToRun} copies of the Part Studio element.`);

    // Match seed instances in memory
    const inst1 = assemblyInstances.find(i => i.id === instance1Id);
    const inst2 = assemblyInstances.find(i => i.id === instance2Id);

    if (!inst1 || !inst2) {
      addLog('error', 'Execution halted: Could not locate seed parts inside active tree.');
      setIsGenerating(false);
      return;
    }

    // Identify target mates that connect Seed 1 and Seed 2
    // A mate connects 1 and 2 if its JSON serialization includes both instance IDs
    const seedMates = assemblyMates.filter(mate => {
      const serialized = JSON.stringify(mate);
      return serialized.includes(instance1Id) && serialized.includes(instance2Id);
    });

    addLog('info', `Scanned assembly relations: Found ${seedMates.length} mates connecting original seeds.`);
    seedMates.forEach(m => addLog('debug', `-> Target mate to chain: "${m.name}" (${m.id})`));

    // Simulator execution engine
    if (simulatorMode) {
      for (let s = 1; s <= stepsToRun; s++) {
        const iNum = s + 2;
        setCurrentStep(s);
        addLog('info', `--- Processing Transition Segment [${iNum - 1} &rarr; ${iNum}] ---`, s);
        
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // 1. Copy part studio
        const mockNewElementId = `e_studio_copy_node_${iNum}`;
        addLog('success', `[PartCopier] Duplicated Part Studio: "${inst1.name.split(' <')[0]} Studio (Copy ${iNum})" &rarr; Id: ${mockNewElementId}`, s);
        
        await new Promise(resolve => setTimeout(resolve, 800));

        // 2. Build configuration & insert
        const originalConfigStr = inst1.configuration;
        const targetConfigStr = `${paramName}=${iNum}; parent=Segment_${iNum-1}`;
        const mockNewInstanceId = `M_SpawnedInstance_${iNum}`;
        addLog('success', `[AssemblyInsert] Inserted part into CAD assembly configured with "${targetConfigStr}" &rarr; Id: ${mockNewInstanceId}`, s);

        // Update instances in simulated memory
        const newMockInstance: OnshapeInstance = {
          id: mockNewInstanceId,
          name: `${inst1.name.split(' <')[0]} <${iNum}>`,
          type: 'Part',
          elementId: mockNewElementId,
          partId: inst1.partId,
          configuration: targetConfigStr,
          documentId: inst1.documentId,
          workspaceId: inst1.workspaceId
        };
        setAssemblyInstances(prev => [...prev, newMockInstance]);

        await new Promise(resolve => setTimeout(resolve, 800));

        // 3. Clone and recreate mates
        if (seedMates.length > 0) {
          const prevInstanceIdInChain = s === 1 ? instance2Id : `M_SpawnedInstance_${iNum - 1}`;
          addLog('info', `[MateEngine] Cloning ${seedMates.length} mates connecting ${prevInstanceIdInChain} &rarr; ${mockNewInstanceId}...`, s);
          
          seedMates.forEach(mate => {
            addLog('success', `[MateEngine] Recreated Mate Relation: "${mate.name} (${iNum - 1} &rarr; ${iNum})" between [${prevInstanceIdInChain}] & [${mockNewInstanceId}]`, s);
          });
        } else {
          addLog('warning', '[MateEngine] Skipped: No original mates found between initial seeds.', s);
        }
      }

      addLog('success', '--- CHAIN GENERATION ARRAY SUCCESS ---');
      addLog('success', `Generated ${stepsToRun} segments successfully. Look at your Onshape workspace!`);
      setIsGenerating(false);
      return;
    }

    // LIVE API execution engine
    try {
      // Track the cumulative instances sequence. Starts with instance 1, instance 2.
      // We will append newly generated instance IDs to this list so segment i can reference s-1.
      const instanceSequenceIds = [instance1Id, instance2Id];

      for (let s = 1; s <= stepsToRun; s++) {
        const iNum = s + 2;
        setCurrentStep(s);
        
        addLog('info', `--- Running API Chain Segment [${iNum - 1} &rarr; ${iNum}] ---`, s);

        // 1. Copy part studio element
        const copyUrl = `${ONSHAPE_API_BASE}/elements/copyelement/${documentInfo.documentId}/workspace/${documentInfo.workspaceId}`;
        addLog('info', `[PartCopier] Sending copy request of underlying Part Studio "${inst1.elementId.substring(0,8)}"...`, s);

        const copyPayload = {
          elementIdSource: inst1.elementId,
          documentIdSource: inst1.documentId,
          workspaceIdSource: documentInfo.workspaceId
        };

        const copyResponse = await fetchFromProxy(copyUrl, 'POST', 'application/json', credentials, copyPayload);

        if (!copyResponse.ok) {
          throw new Error(`Failed to copy Part Studio on step ${s}: ${copyResponse.statusText}`);
        }

        const copiedElementData = await copyResponse.json();
        const newPsElementId = copiedElementData.id || copiedElementData.elementId;
        addLog('success', `[PartCopier] Duplicated Part Studio successfully! New element ID: ${newPsElementId}`, s);

        // Build target configuration string
        const parsedAndVaryingConfig = parseAndBuildConfiguration(inst1.configuration, paramName, iNum);

        // Fetch parts in the newly copied Part Studio to find the correct part ID
        addLog('info', `[PartScanner] Querying parts inside duplicated Part Studio "${newPsElementId}" under configuration "${parsedAndVaryingConfig}"...`, s);
        const partsUrl = `${ONSHAPE_API_BASE}/parts/d/${documentInfo.documentId}/w/${documentInfo.workspaceId}/e/${newPsElementId}?configuration=${encodeURIComponent(parsedAndVaryingConfig)}`;
        const partsResponse = await fetchFromProxy(partsUrl, 'GET', '', credentials);

        if (!partsResponse.ok) {
          throw new Error(`Failed to query parts inside copied Part Studio element ${newPsElementId}: ${partsResponse.statusText}`);
        }

        const psParts = await partsResponse.json();
        let targetPartId = inst1.partId;

        if (!Array.isArray(psParts)) {
          addLog('warning', `[PartScanner] Parts response was not an array (type: ${typeof psParts}). Attempting to proceed with original Part ID.`, s);
        } else {
          addLog('debug', `[PartScanner] Scanned ${psParts.length} parts inside copied Part Studio under target configuration.`, s);
          const partWithSameId = psParts.find((p: any) => p.partId === inst1.partId);

          if (partWithSameId) {
            addLog('success', `[PartScanner] Found match by ID: "${partWithSameId.name}" (${inst1.partId})`, s);
          } else {
            addLog('warning', `[PartScanner] Part ID "${inst1.partId}" not found in copied Studio. Searching by part name...`, s);
            
            const basePartName = inst1.name.split(' <')[0].trim();
            const cleanBasePartName = basePartName.toLowerCase();
            const cleanOriginalName = inst1.name.toLowerCase();

            const partWithSameName = psParts.find((p: any) => {
              if (!p.name) return false;
              const pn = p.name.trim().toLowerCase();
              return pn === cleanBasePartName || pn === cleanOriginalName;
            });

            if (partWithSameName) {
              targetPartId = partWithSameName.partId;
              addLog('success', `[PartScanner] Found match by name! Part: "${partWithSameName.name}" (New Part ID: "${targetPartId}")`, s);
            } else {
              // Gracefully handle composite parts or custom part types not listed in /api/parts
              addLog('warning', `[PartScanner] Precise match not found in standard parts list. Proceeding with name: "${basePartName}" and ID: "${inst1.partId}".`, s);
              targetPartId = inst1.partId;
            }
          }
        }

        addLog('info', `[AssemblyInsert] Inserting part with target configuration parameters: "${parsedAndVaryingConfig}"...`, s);

        // 2. Insert copy part into assembly
        const insertUrl = `${ONSHAPE_API_BASE}/assemblies/d/${documentInfo.documentId}/w/${documentInfo.workspaceId}/e/${documentInfo.elementId}/instances`;
        const insertPayload = {
          documentId: documentInfo.documentId,
          elementId: newPsElementId,
          partId: targetPartId,
          configuration: parsedAndVaryingConfig,
          includePartTypes: [
            "PARTS",
            "SKETCHES",
            "SURFACES",
            "FLATTENED_PARTS",
            "COMPOSITE_PARTS",
            "PART_STUDIOS",
            "WIRES",
            "UNKNOWN"
          ]
        };

        const insertResponse = await fetchFromProxy(insertUrl, 'POST', 'application/json', credentials, insertPayload);

        if (!insertResponse.ok) {
          throw new Error(`Failed to insert instance on step ${s}: ${insertResponse.statusText}`);
        }

        addLog('success', '[AssemblyInsert] Instance created on Onshape server!', s);

        // Fetch assembly definition to find the ID of the newly added instance
        addLog('info', '[AssemblyScanner] Tracking and capturing new assembly instances...', s);
        const assemblyScanUrl = `${ONSHAPE_API_BASE}/assemblies/d/${documentInfo.documentId}/w/${documentInfo.workspaceId}/e/${documentInfo.elementId}?includeMateFeatures=true&includeMateConnectors=true&includeNonSolids=true`;
        const scanResponse = await fetchFromProxy(assemblyScanUrl, 'GET', '', credentials);

        if (!scanResponse.ok) {
          throw new Error(`Failed to scan assembly after step ${s} insert.`);
        }

        const scanData = await scanResponse.json();
        const activeInstances = scanData.rootAssembly?.instances || [];
        
        // Find instance ID that was newly added
        // It points to newPsElementId and is not yet in our mapped sequence
        const newInst = activeInstances.find((ai: any) => 
          ai.elementId === newPsElementId && 
          !instanceSequenceIds.includes(ai.id)
        );

        if (!newInst) {
          throw new Error(`Instance tracker failed: Could not locate newly inserted parts referencing studio ${newPsElementId}`);
        }

        const spawnedInstanceId = newInst.id;
        addLog('success', `[AssemblyScanner] Confirmed newly active part: "${newInst.name}" (Instance: ${spawnedInstanceId})`, s);

        // 3. Clone and recreate mates connecting previous instance and newly inserted instance
        if (seedMates.length > 0) {
          const prevInstanceIdInChain = instanceSequenceIds[instanceSequenceIds.length - 1];
          addLog('info', `[MateEngine] Replicating original seed mates. Connecting: [${prevInstanceIdInChain}] to [${spawnedInstanceId}]`, s);

          for (const mate of seedMates) {
            // Re-serialize feature JSON replacing seed instance IDs:
            // Substitute instance1Id with prevInstanceIdInChain
            // Substitute instance2Id with spawnedInstanceId
            const origStr = JSON.stringify(mate);
            let replacedStr = origStr;
            replacedStr = replacedStr.split(instance2Id).join(spawnedInstanceId);
            replacedStr = replacedStr.split(instance1Id).join(prevInstanceIdInChain);

            const clonedFeature = JSON.parse(replacedStr);
            // Clear current feature id so Onshape generates a brand new relation ID
            delete clonedFeature.id;
            // Set custom name
            clonedFeature.name = `${mate.name} (Chain ${iNum - 1} &rarr; ${iNum})`;

            addLog('debug', `[MateEngine] Serialized payload signature: Creating mate: "${clonedFeature.name}"`, s);

            const featureCreateUrl = `${ONSHAPE_API_BASE}/assemblies/d/${documentInfo.documentId}/w/${documentInfo.workspaceId}/e/${documentInfo.elementId}/features`;
            const featurePayload = {
              feature: clonedFeature
            };

            const featureResponse = await fetchFromProxy(featureCreateUrl, 'POST', 'application/json', credentials, featurePayload);

            if (!featureResponse.ok) {
              const errBody = await featureResponse.text();
              addLog('warning', `[MateEngine] Feature creation returned error: ${featureResponse.statusText}. Error body: ${errBody}`, s);
            } else {
              addLog('success', `[MateEngine] Mate relation replicated successfully!`, s);
            }
          }
        } else {
          addLog('warning', '[MateEngine] Skipped: No original mates found connecting seed 1 and seed 2.', s);
        }

        // Store this spawned instance in our index for the next iteration
        instanceSequenceIds.push(spawnedInstanceId);
      }

      addLog('success', '✨ --- ASSEMBLY AUTOMATION COMPLETED --- ✨');
      addLog('success', `Successfully processed ${stepsToRun} transition cycles. Your CAD assembly has been modified!`);
    } catch (e: any) {
      console.error(e);
      addLog('error', `Execution Error during loop: ${e.message || e}`);
    } finally {
      setIsGenerating(false);
      // Refresh list to show newly added parts
      handleLoadAssembly();
    }
  };

  const parseAndBuildConfiguration = (originalConfig: string, paramName: string, newValue: number): string => {
    if (!originalConfig) {
      return `${paramName}=${newValue}`;
    }
    const parts = originalConfig.split(';').map(p => p.trim());
    let found = false;
    const updatedParts = parts.map(part => {
      const [key, value] = part.split('=');
      if (key && key.trim() === paramName) {
        found = true;
        return `${key.trim()}=${newValue}`;
      }
      return part;
    });
    if (!found) {
      updatedParts.push(`${paramName}=${newValue}`);
    }
    return updatedParts.filter(Boolean).join('; ');
  };

  return (
    <div className="min-h-screen bg-[#F0F2F5] font-sans text-gray-850 flex flex-col antialiased selection:bg-blue-500/20">
      {/* Top Header */}
      <header className="border-b border-gray-300 bg-[#2C3E50] text-[#E9ECEF] sticky top-0 z-50 px-6 py-3.5 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/10 border border-white/20 rounded-lg text-blue-300">
            <Box className="w-5 h-5 text-blue-300" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-white flex items-center gap-1.5">
              Onshape Assembly Multi-Config Generator
            </h1>
            <p className="text-[11px] text-gray-300">
              Element panel right-side automation for parametric array CAD generation
            </p>
          </div>
        </div>

        {/* CAD status details */}
        <div className="flex items-center gap-3 text-xs">
          {isAssemblyLoaded && (
            <div className="hidden sm:flex items-center gap-1.5 bg-emerald-500/15 text-emerald-350 px-2.5 py-1 rounded-md border border-emerald-500/25 font-medium">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Connected to Onshape Tab
            </div>
          )}

          {simulatorMode && (
            <div className="flex items-center gap-1.5 bg-amber-500/15 text-amber-300 px-2.5 py-1 rounded-md border border-amber-500/25 font-medium">
              <Cpu className="w-3.5 h-3.5" />
              Simulator Mode
            </div>
          )}
        </div>
      </header>

      {/* Main Content Workspace Layout - 2 Columns */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left column (Config forms and Instructions) */}
        <div className="lg:col-span-6 space-y-6 flex flex-col">
          {/* Instructions Widget */}
          <OnshapeInstructions />

          {/* Config form */}
          <OnshapeConfigForm
            credentials={credentials}
            onCredentialsChange={handleCredentialsChange}
            documentInfo={documentInfo}
            onDocumentInfoChange={handleDocumentInfoChange}
            simulatorMode={simulatorMode}
            onSimulatorModeChange={handleSimulatorModeChange}
            onLoadAssembly={handleLoadAssembly}
            isAssemblyLoaded={isAssemblyLoaded}
          />
        </div>

        {/* Right column (Generator Controls and Live Logs Console) */}
        <div className="lg:col-span-6 space-y-6 flex flex-col">
          {/* Main parameters form toggled once tree is loaded */}
          <OnshapeGeneratorControls
            instances={assemblyInstances}
            isAssemblyLoaded={isAssemblyLoaded}
            onGenerate={handleGenerateChain}
            isGenerating={isGenerating}
          />

          {/* Live scrolling terminal */}
          <OnshapeLiveLogs
            logs={logs}
            totalSteps={totalSteps}
            currentStep={currentStep}
            isGenerating={isGenerating}
            onClearLogs={clearLogs}
          />
        </div>
      </main>

      {/* Humble Footer containing info credits */}
      <footer className="mt-auto border-t border-gray-300 py-4.5 px-6 bg-[#F8F9FA]">
        <div id="applet-footer-inner" className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between text-[11px] text-gray-500 gap-2">
          <span>
            Onshape Assembly Right-Side Extension — Executed inside Sandbox iframe.
          </span>
          <span className="font-mono text-gray-400">
            Requires: documents:read,write | assemblies:read,write
          </span>
        </div>
      </footer>
    </div>
  );
}
