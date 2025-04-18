import {MongoClient, Collection, ObjectId} from "mongodb";
import { getEnvOr } from './utils.js';
const connectionString = getEnvOr("MONGODB_URI", "mongodb://127.0.0.1:27017")
const mongo = new MongoClient(connectionString)

export interface Player {
    _id: ObjectId,
    discordID: string,
    nickName: string,
    email: string,
    isBanned: boolean,
    reason: string | null,
    bedrockNickName: string | null,
    uuid: string
}
export interface RpUser {
    _id: any, // DiscordID
    count: number, // Count of RP's
    banned: boolean,
}

export interface ResourcePack {
    _id: string, // code
    userId: string, // Author id
    size: number | null, 
    downloadedSize: number, // Saved size
    signPlaced: boolean
}

export let players: Collection<Player>;
export let rpUsers: Collection<RpUser>;
export let resourcePacks: Collection<ResourcePack>;

export async function init() {
    await mongo.connect()
    const db = mongo.db("flamingo")
    players = db.collection<Player>("players")
    rpUsers = db.collection<RpUser>("rpusers")
    resourcePacks = db.collection<ResourcePack>("resourcepacks")

    return "Successfully connected to MongoDB"
}
