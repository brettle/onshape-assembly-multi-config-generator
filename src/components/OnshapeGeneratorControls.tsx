import React, { useState, useEffect } from 'react';
import { OnshapeInstance } from '../types';
import { Play, Layers, HelpCircle, Variable, AlertTriangle, ArrowRight } from 'lucide-react';

interface OnshapeGeneratorControlsProps {
  instances: OnshapeInstance[];
  isAssemblyLoaded: boolean;
  onGenerate: (params: {
    instance1Id: string;
    instance2Id: string;
    totalInstances: number;
    paramName: string;
  }) => void;
  isGenerating: boolean;
}

export default function OnshapeGeneratorControls({
  instances,
  isAssemblyLoaded,
  onGenerate,
  isGenerating
}: OnshapeGeneratorControlsProps) {
  const [inst1Id, setInst1Id] = useState('');
  const [inst2Id, setInst2Id] = useState('');
  const [totalCount, setTotalCount] = useState(5);
  const [paramName, setParamName] = useState('index');
  const [samePartOnly, setSamePartOnly] = useState(true);

  // Auto-fill selections when instances list is populated
  useEffect(() => {
    if (instances.length >= 2) {
      // Find two instances of the same part if possible
      let foundPair = false;
      for (let i = 0; i < instances.length; i++) {
        for (let j = i + 1; j < instances.length; j++) {
          if (instances[i].partId === instances[j].partId && instances[i].elementId === instances[j].elementId) {
            setInst1Id(instances[i].id);
            setInst2Id(instances[j].id);
            foundPair = true;
            break;
          }
        }
        if (foundPair) break;
      }

      if (!foundPair) {
        setInst1Id(instances[0].id);
        setInst2Id(instances[1].id);
      }
    } else {
      setInst1Id('');
      setInst2Id('');
    }
  }, [instances]);

  // Attempt to auto-detect parameter name when Instance 1 and Instance 2 change
  useEffect(() => {
    const inst1 = instances.find(i => i.id === inst1Id);
    const inst2 = instances.find(i => i.id === inst2Id);
    
    if (inst1 && inst2 && inst1.configuration && inst2.configuration) {
      // Parse configuration parameters, e.g. "param1=val1; param2=val2"
      const parseConfig = (str: string) => {
        const params: Record<string, string> = {};
        str.split(';').forEach(p => {
          const parts = p.split('=');
          if (parts[0] && parts[1]) {
            params[parts[0].trim()] = parts[1].trim();
          }
        });
        return params;
      };

      const params1 = parseConfig(inst1.configuration);
      const params2 = parseConfig(inst2.configuration);

      // Find a key that varies between the two
      const varyingKey = Object.keys(params1).find(k => params2[k] !== undefined && params1[k] !== params2[k]);
      if (varyingKey) {
        setParamName(varyingKey);
      }
    }
  }, [inst1Id, inst2Id, instances]);

  const selectedInst1 = instances.find(i => i.id === inst1Id);
  
  // Filter list for Instance 2 based on samePartOnly constraint
  const inst2Options = instances.filter(inst => {
    if (inst.id === inst1Id) return false;
    if (samePartOnly && selectedInst1) {
      return inst.elementId === selectedInst1.elementId && inst.partId === selectedInst1.partId;
    }
    return true;
  });

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inst1Id || !inst2Id) return;
    onGenerate({
      instance1Id: inst1Id,
      instance2Id: inst2Id,
      totalInstances: totalCount,
      paramName
    });
  };

  const isCompatible = selectedInst1 && instances.find(i => i.id === inst2Id)?.partId === selectedInst1.partId;

  if (!isAssemblyLoaded) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-500 border-dashed shadow-sm">
        <Layers className="w-10 h-10 text-gray-300 mx-auto mb-3" />
        <p className="text-sm font-semibold text-gray-800">Assembly Source Unconnected</p>
        <p className="text-xs text-gray-400 mt-1.5 max-w-xs mx-auto leading-relaxed">
          Establish Onshape document reference connection first to index assembly parts, choose mating instances, and setup cloned array copying.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
      <h3 className="text-gray-900 font-bold flex items-center gap-2 pb-3 border-b border-gray-150">
        <Layers className="w-5 h-5 text-[#1A73E8]" />
        Generation Configuration Parameters
      </h3>

      <form id="generator-controls-form" onSubmit={handleStart} className="space-y-4">
        {/* Row 1: Instance Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1" htmlFor="instance-1-select">
              Instance 1 (First Reference Part)
            </label>
            <select
              id="instance-1-select"
              value={inst1Id}
              onChange={(e) => setInst1Id(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded px-2.5 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/10 focus:border-[#1A73E8] transition-all"
            >
              <option value="" disabled>-- Choose First Instance --</option>
              {instances.map(inst => (
                <option key={inst.id} value={inst.id}>
                  {inst.name}
                </option>
              ))}
            </select>
            {selectedInst1 && (
              <p className="text-[10.5px] text-gray-400 mt-1 italic">
                Studio: {selectedInst1.elementId.substring(0, 8)}... | Configuration: {selectedInst1.configuration || 'Default'}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-gray-700" htmlFor="instance-2-select">
                Instance 2 (Second Reference Part)
              </label>
              <label className="flex items-center gap-1 text-[10px] text-gray-400 cursor-pointer select-none">
                <input
                  id="same-part-only-checkbox"
                  type="checkbox"
                  checked={samePartOnly}
                  onChange={(e) => setSamePartOnly(e.target.checked)}
                  className="rounded border-gray-300 text-[#1A73E8] focus:ring-1 focus:ring-offset-0 focus:ring-[#1A73E8]"
                />
                Same part shape type
              </label>
            </div>
            <select
              id="instance-2-select"
              value={inst2Id}
              onChange={(e) => setInst2Id(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded px-2.5 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/10 focus:border-[#1A73E8] transition-all"
            >
              <option value="" disabled>-- Choose Second Instance --</option>
              {inst2Options.map(inst => (
                <option key={inst.id} value={inst.id}>
                  {inst.name}
                </option>
              ))}
            </select>
            {instances.find(i => i.id === inst2Id) && (
              <p className="text-[10.5px] text-gray-400 mt-1 italic">
                Configuration: {instances.find(i => i.id === inst2Id)?.configuration || 'Default'}
              </p>
            )}
          </div>
        </div>

        {/* Compatibility and warning notice */}
        {!isCompatible && inst1Id && inst2Id && (
          <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-800 leading-normal">
              Warning: Selected instances reference different part studios. For proper geometric clone arraying, Onshape generation works best with instances referencing identical Part Studio shapes.
            </p>
          </div>
        )}

        {/* Row 2: Variable Count and Parameter */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1" htmlFor="param-name-input">
              <Variable className="w-3.5 h-3.5 text-[#1A73E8]" />
              Configuration Parameter Variable
            </label>
            <input
              id="param-name-input"
              type="text"
              value={paramName}
              onChange={(e) => setParamName(e.target.value)}
              placeholder="e.g. index, height"
              className="w-full bg-white border border-gray-300 rounded px-2.5 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/10 focus:border-[#1A73E8]"
              required
            />
            <p className="text-[10.5px] text-gray-400 mt-1 leading-normal">
              The configuration parameter variable key (e.g. <code className="bg-gray-100 px-1 rounded text-gray-650 font-mono">index=3</code>) representing current copy index.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1" htmlFor="total-count-input">
              Total Chains (Seed + New Clones)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="total-count-input"
                type="number"
                min={3}
                max={50}
                value={totalCount}
                onChange={(e) => setTotalCount(Number(e.target.value))}
                className="w-full bg-white border border-gray-300 rounded px-2.5 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/10 focus:border-[#1A73E8]"
              />
              <div className="bg-gray-50 px-3 py-2 border border-gray-200 rounded text-xs text-gray-500 font-semibold shrink-0">
                Spawns {Math.max(0, totalCount - 2)} clones
              </div>
            </div>
            <p className="text-[10.5px] text-gray-400 mt-1 leading-normal">
              Target sequence length. Includes original 2 seed parts, then generates configured copies {totalCount > 2 ? `indexes 3 through ${totalCount}` : ''}.
            </p>
          </div>
        </div>

        {/* Row 3: Action Buttons */}
        <div className="pt-4 flex items-center justify-between border-t border-gray-150">
          <div className="text-[11px] text-gray-400 max-w-xs hidden md:block leading-normal">
            Clones underlying Part Studios, overrides parametric configuration parameters, and mirrors mates sequentially to link segment array instances.
          </div>
          <button
            id="start-generation-btn"
            type="submit"
            disabled={isGenerating || !inst1Id || !inst2Id}
            className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-2.5 rounded-lg shadow-sm disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2.5 transition-all duration-200"
          >
            {isGenerating ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                Executing Generative Chains...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white text-white" />
                Generate Assembly Array
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
