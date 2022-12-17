export function getEnvOr(name, or) {
    let data = process.env[name];
    return data != null ? data : or;
}
