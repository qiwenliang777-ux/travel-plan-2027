declare global {
  interface Window {
    _AMapSecurityConfig?: { securityJsCode: string };
  }
  const AMap: any;
}

export {};