export interface OnshapeCredentials {
  accessKey: string;
  secretKey: string;
}

export interface OnshapeDocumentInfo {
  documentId: string;
  workspaceId: string;
  elementId: string;
}

export interface OnshapeInstance {
  id: string; // instanceId
  name: string;
  type: string; // Part, PartStudio, Assembly
  elementId: string; // Part Studio / Sub-assembly element ID
  partId: string; // ID of the specific part shape
  configuration: string; // Original configuration string
  documentId: string;
  workspaceId: string;
}

export interface OnshapeMateFeature {
  id: string;
  name: string;
  featureType: string;
  featureData?: any;
  parameters?: Array<{
    parameterId: string;
    value: any;
    [key: string]: any;
  }>;
  [key: string]: any;
}

export interface AppLogEntry {
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'debug';
  message: string;
  step?: number;
}
