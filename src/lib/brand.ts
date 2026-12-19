/** 品牌素材地址会跟随 Vite 的 base 前缀，确保 GitHub Pages 子路径下也能加载。 */
export function brandAsset(file: string): string {
  return `${import.meta.env.BASE_URL}brand/${file}`;
}
