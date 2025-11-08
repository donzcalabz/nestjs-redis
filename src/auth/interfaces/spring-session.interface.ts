export interface SpringSessionData {
  sessionId: string;
  creationTime: number;
  lastAccessedTime: number;
  maxInactiveInterval: number;
  sessionAttrs: Record<string, any>;
}

export interface SpringSecurityContext {
  authentication: {
    principal: {
      username: string;
      [key: string]: any;
    };
    authenticated: boolean;
    authorities: Array<{ authority: string }>;
    [key: string]: any;
  };
}

export interface UserInfo {
  username: string;
  authorities: string[];
  authenticated: boolean;
}
