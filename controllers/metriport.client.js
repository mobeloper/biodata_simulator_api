// Optional Metriport proxy support. The Metriport SDK is NOT a dependency of this project: the original
// `@metriport/api` package was removed from npm, and its successor `@metriport/api-sdk` is large. The legacy
// proxy routes therefore load an SDK only if (a) METRIPORT_API_KEY is set and (b) one is installed:
//     npm install @metriport/api-sdk
// Not verified against Metriport's live sandbox.
const PLACEHOLDER = "your-metriport-api-key-here";
const CANDIDATES = ["@metriport/api-sdk", "@metriport/api"];

export const METRIPORT_DISABLED = "Metriport proxy disabled. Set METRIPORT_API_KEY and install the optional SDK: npm install @metriport/api-sdk";

export async function getMetriportClient({ env = process.env, importer = (name) => import(name) } = {}) {
    const key = env.METRIPORT_API_KEY;
    if (!key || key === PLACEHOLDER) return null;
    const url = env.METRIPORT_API_URL || "https://api.sandbox.metriport.com";
    for (const name of CANDIDATES) {
        let mod;
        try { mod = await importer(name); } catch { continue; }
        // new SDK: MetriportDevicesApi(key, { baseAddress }); legacy SDK: Metriport(key, baseUrl)
        if (mod.MetriportDevicesApi) return new mod.MetriportDevicesApi(key, { baseAddress: url });
        if (mod.Metriport) return new mod.Metriport(key, url);
    }
    return null;
}
