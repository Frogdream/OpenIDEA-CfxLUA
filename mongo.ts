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
    reason: string | null
}
export let players: Collection<Player>;

export async function init() {
    await mongo.connect()
    const db = mongo.db("flamingo")
    players = db.collection<Player>("players")

    return "Successfully connected to MongoDB"
}
