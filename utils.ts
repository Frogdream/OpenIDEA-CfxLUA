import * as dotenv from "dotenv";
let envLoaded = false
export function getEnvOr(name: string, or: string) {
    if (!envLoaded) {
        dotenv.config()
        envLoaded = true
    }
    let data = process.env[name]
    return data != null ? data : or
}