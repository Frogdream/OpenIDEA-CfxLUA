export function getEnvOr(name: string, or: string) {
    let data = process.env[name]
    return data != null ? data : or
}