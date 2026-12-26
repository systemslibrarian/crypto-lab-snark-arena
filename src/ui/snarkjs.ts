const BASE = import.meta.env.BASE_URL;
const SNARKJS_URL = `${BASE}vendor/snarkjs.min.js`;

let snarkjsPromise: Promise<any> | null = null;

/** Lazily load the hash-pinned checked-in snarkjs browser bundle once. */
export function loadSnarkjs(): Promise<any> {
  const host = window as unknown as { snarkjs?: any };
  if (host.snarkjs) return Promise.resolve(host.snarkjs);
  if (snarkjsPromise) return snarkjsPromise;

  snarkjsPromise = new Promise<any>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SNARKJS_URL;
    script.async = true;
    const fail = (message: string): void => {
      script.remove();
      reject(new Error(message));
    };
    script.onload = () => {
      if (host.snarkjs) resolve(host.snarkjs);
      else fail('snarkjs global missing');
    };
    script.onerror = () => fail('failed to load snarkjs');
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    snarkjsPromise = null;
    throw error;
  });
  return snarkjsPromise;
}

export async function fetchVerificationKey(url: string, cache?: RequestCache): Promise<any> {
  const response = await fetch(url, { cache });
  if (!response.ok) throw new Error(`verification-key request failed (${response.status})`);
  return response.json();
}

export function artifactUrl(path: string): string {
  return `${BASE}zk/${path}`;
}
