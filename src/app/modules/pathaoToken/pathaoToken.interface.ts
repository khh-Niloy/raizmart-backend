export interface IPathaoToken {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  tokenType?: string;
  scope?: string[];
  provider?: string;
}
