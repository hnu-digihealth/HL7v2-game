
// define available configurations
interface Config {
    path: string;
    port: number;
    prefixes: string[];
    poolSize: number;
    oieHost: string;
}

// construct config object from environment variables
export const config: Config = {
    path: process.env.PUBLIC_BASE_PATH || "",
    port: parseInt(process.env.PORT || '8080', 10),
    prefixes: (process.env.PREFIXES || 'STA').split(","),
    poolSize: parseInt(process.env.POOL_SIZE || '100', 10),
    oieHost: process.env.OIE_HOST || "",
};

export function isValidURI(value: string) {
    try {
        new URL (value);
        return true;
    } catch {
        return false;
    }
}

// validate config
if (isNaN(config.port) || config.port < 1024 || config.port > 49151) {
    throw new Error('Invalid PORT environment variable (1024 - 49151)');
}
if (config.prefixes.length === 0) {
    throw new Error('Invalid PREFIXES environment variable (length > 1)');
}
if (isNaN(config.poolSize) || config.poolSize < config.prefixes.length) {
    throw new Error('Invalid pool size environment variable (poolSize >= prefix.length)');
}
if (config.oieHost.length == 0 || !isValidURI(config.oieHost)) {
    console.log("OIE Host is invalid. Server will not validate incoming messages!")
}
