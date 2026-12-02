import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { USER_AGENT } from "../config";

const RETRIES = 4;
const TIMEOUT_MS = 180_000;

export async function fetchBytes(url: string): Promise<Uint8Array<ArrayBuffer>> {

    let lastError: unknown;

    for (let attempt = 0; attempt <= RETRIES; attempt++) {

        if (attempt > 0) {

            await Bun.sleep(1000 * 2 ** attempt);

        }

        try {

            const response = await fetch(url, {

                headers: { "User-Agent": USER_AGENT },
                signal: AbortSignal.timeout(TIMEOUT_MS),

            });

            if (!response.ok) {

                throw new Error(`HTTP ${response.status} for ${url}`);

            }

            return new Uint8Array(await response.arrayBuffer());

        } catch (error) {

            lastError = error;

        }

    }

    throw lastError;

}

export async function fetchJson<T>(url: string): Promise<T> {

    return JSON.parse(new TextDecoder().decode(await fetchBytes(url))) as T;

}

export async function writeBytes(path: string, bytes: Uint8Array<ArrayBuffer>): Promise<void> {

    await mkdir(dirname(path), { recursive: true });
    await Bun.write(path, bytes);

}

export async function cachedBytes(path: string, url: string): Promise<Uint8Array<ArrayBuffer>> {

    const file = Bun.file(path);

    if (await file.exists()) {

        return new Uint8Array(await file.arrayBuffer());

    }

    const bytes = await fetchBytes(url);

    await writeBytes(path, bytes);

    return bytes;

}

export async function cachedJson<T>(path: string, url: string): Promise<T> {

    return JSON.parse(new TextDecoder().decode(await cachedBytes(path, url))) as T;

}

export async function cachedText(path: string, url: string): Promise<string> {

    return new TextDecoder().decode(await cachedBytes(path, url));

}
