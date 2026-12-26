/** 运行时读取环境变量：优先 process.env，兼容构建/开发期的 import.meta.env */
export function runtimeEnv(name: string): string | undefined {
  const nodeEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  if (nodeEnv && Object.prototype.hasOwnProperty.call(nodeEnv, name)) return nodeEnv[name];
  const viteEnv = import.meta.env as Record<string, string | undefined>;
  const fromVite = viteEnv[name];
  return fromVite !== undefined && fromVite !== '' ? fromVite : undefined;
}
