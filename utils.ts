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

const crypto = require('crypto');
const hexToUuid = require('hex-to-uuid');

export const javaHash = (input: string) => {
    var md5Bytes = crypto.createHash('md5').update(input).digest()
    md5Bytes[6] &= 0x0f;  // clear version        
    md5Bytes[6] |= 0x30;  // set to version 3     
    md5Bytes[8] &= 0x3f;  // clear variant        
    md5Bytes[8] |= 0x80;  // set to IETF variant  
    return hexToUuid(md5Bytes.toString('hex'))
}