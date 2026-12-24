// The standalone export supplies the same assets as data URLs.
declare global {
  interface Window {
    emberfallAssets?: Record<string, string>
  }
}
export const asset = (path: string) => window.emberfallAssets?.[path] ?? path
