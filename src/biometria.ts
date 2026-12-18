/**
 * Biometria do aparelho (digital ou rosto — o Face ID / desbloqueio facial do celular).
 * Usa WebAuthn com "verificação do usuário obrigatória": quem confirma é o próprio
 * celular. O app NÃO guarda foto de rosto nem digital, só um identificador da credencial.
 */

const CHAVE = 'cecri-biometria';

export interface Biometria {
  userId: string;
  credId: string; // base64url
}

const paraB64 = (buf: ArrayBuffer): string =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const deB64 = (s: string): Uint8Array => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(b.length));
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
};

const desafio = (): Uint8Array => {
  const a = new Uint8Array(new ArrayBuffer(32));
  crypto.getRandomValues(a);
  return a;
};

export function lerBiometria(): Biometria | null {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    return v && typeof v.userId === 'string' && typeof v.credId === 'string' ? v : null;
  } catch {
    return null;
  }
}

export function apagarBiometria(): void {
  try { localStorage.removeItem(CHAVE); } catch { /* ok */ }
}

/** O aparelho tem digital / rosto configurado e o navegador deixa usar? */
export async function biometriaDisponivel(): Promise<boolean> {
  try {
    if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials) return false;
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

/** Cadastra a biometria desta pessoa neste aparelho. Precisa ser chamada de um toque. */
export async function ativarBiometria(userId: string, nome: string): Promise<Biometria> {
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: desafio(),
      rp: { name: 'CECRI KIDS', id: window.location.hostname },
      user: { id: new TextEncoder().encode(userId), name: nome, displayName: nome },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
      timeout: 60000,
    },
  })) as PublicKeyCredential | null;
  if (!cred) throw new Error('cancelado');
  const bio: Biometria = { userId, credId: paraB64(cred.rawId) };
  localStorage.setItem(CHAVE, JSON.stringify(bio));
  return bio;
}

/** Pede a digital / o rosto. true = o celular confirmou que é o dono. */
export async function confirmarBiometria(bio: Biometria): Promise<boolean> {
  try {
    const r = await navigator.credentials.get({
      publicKey: {
        challenge: desafio(),
        allowCredentials: [{ type: 'public-key', id: deB64(bio.credId) }],
        userVerification: 'required',
        rpId: window.location.hostname,
        timeout: 60000,
      },
    });
    return !!r;
  } catch {
    return false;
  }
}
