import React, { useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp, Key, Settings, Cpu } from 'lucide-react';
import { motion } from 'motion/react';

export default function OnshapeInstructions() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm transition-all duration-300">
      <button
        id="instructions-toggle-btn"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full text-gray-800 hover:text-gray-900 font-semibold transition-colors"
      >
        <span className="flex items-center gap-2.5">
          <HelpCircle className="w-5 h-5 text-[#1A73E8]" />
          Setup & Usage System Guide
        </span>
        {isOpen ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
      </button>

      {isOpen && (
        <div id="instructions-content-container" className="mt-4 pt-4 border-t border-gray-100 text-gray-600 text-sm space-y-5 animate-fadeIn">
          {/* Section 1: Pre-requisites in CAD */}
          <div className="space-y-2">
            <h4 className="font-bold text-gray-900 flex items-center gap-2">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-50 text-xs font-bold text-blue-600 border border-blue-200">1</span>
              CAD Assembly Configuration Setup
            </h4>
            <ul className="list-disc pl-6 space-y-1.5 text-gray-600">
              <li>Insert <strong>two</strong> reference instances of the <em>same</em> part Studio.</li>
              <li>Optionally configure them uniquely (e.g. set a configuration variable like <code className="bg-gray-100 border border-gray-200 px-1 py-0.5 rounded text-blue-600 font-mono text-xs">index=1</code> for Instance 1, and <code className="bg-gray-100 border border-gray-200 px-1 py-0.5 rounded text-blue-600 font-mono text-xs">index=2</code> for Instance 2).</li>
              <li>Define the <strong>mates</strong> (e.g. Fastened, Revolute) connecting these original instances. The automation links subsequent clones in sequence (<code className="bg-gray-100 px-1 text-gray-700 rounded font-mono text-xs">i &rarr; i+1</code>) using these same mates.</li>
            </ul>
          </div>

          {/* Section 2: Getting API Keys */}
          <div className="space-y-2">
            <h4 className="font-bold text-gray-900 flex items-center gap-2">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-50 text-xs font-bold text-blue-600 border border-blue-200">2</span>
              Generate Onshape Client Keys
            </h4>
            <p className="text-gray-600 pl-6 leading-relaxed">
              This client-side browser application calls Onshape servers via CORS proxies securely.
            </p>
            <ol className="list-decimal pl-10 space-y-1.5 text-gray-600">
              <li>Log into the <a href="https://dev-portal.onshape.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline font-medium">Onshape Developer Portal</a>.</li>
              <li>Create a new **API key** under the developer keys workspace.</li>
              <li>Toggle permission scopes: <strong>Document: Read/Write</strong> and <strong>Assembly: Read/Write</strong>.</li>
              <li>Copy and paste your credentials into the secure form below. They remain stored safely inside local sandboxed <code className="bg-gray-100 px-1 rounded text-red-600 font-mono text-xs">localStorage</code>.</li>
            </ol>
          </div>

          {/* Section 3: App Execution Steps */}
          <div className="space-y-2">
            <h4 className="font-bold text-gray-900 flex items-center gap-2">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-50 text-xs font-bold text-blue-600 border border-blue-200">3</span>
              Integrated Orchestration Steps
            </h4>
            <div className="pl-6 space-y-2 text-gray-600">
              <p>When executing <strong>Generate Assembly Array</strong>, the engine performs the following tasks in series:</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                  <div className="text-[10px] text-blue-600 uppercase tracking-wider font-bold mb-1">Step A: Studio Cloner</div>
                  <p className="text-xs text-gray-500 leading-normal">Creates unique duplicated Part Studio elements to hold individual configurations.</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                  <div className="text-[10px] text-blue-600 uppercase tracking-wider font-bold mb-1">Step B: Instance Creator</div>
                  <p className="text-xs text-gray-500 leading-normal">Inserts the parts into the active assembly tab, overriding configurations with the current index sequence.</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                  <div className="text-[10px] text-blue-600 uppercase tracking-wider font-bold mb-1">Step C: Mate Replication</div>
                  <p className="text-xs text-gray-500 leading-normal">Extracts original mates connecting Seed 1 and Seed 2, then mirrors those mates between <code className="bg-gray-100 px-1.5 rounded text-gray-700">i</code> and <code className="bg-gray-100 px-1.5 rounded text-gray-700">i+1</code>.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Simulator Mode */}
          <div className="space-y-1 bg-amber-50 border border-amber-200/60 p-4 rounded-lg flex items-start gap-3">
            <Cpu className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h5 className="font-bold text-amber-800 text-xs uppercase tracking-wider">No keys handy? Try Sandbox Simulator!</h5>
              <p className="text-xs text-amber-700/90 mt-1 leading-normal">
                Toggle <strong>Simulator Mode</strong> below to execute fictitious CAD copies, part creations, and mate alignments with the exact response times, and live logging terminal details!
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
