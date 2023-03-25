import {MongoClient, Collection, ObjectId} from "mongodb";

const connectionString = process.env.MONGODB_URI != null ? process.env.MONGODB_URI : "mongodb://127.0.0.1:27017"
const mongo = new MongoClient(connectionString)

export interface Player {
    _id: ObjectId,
    discordID: string,
    nickName: string,
    email: string,
    isBanned: boolean,
    reason: string | null
}
export interface RpUsers {
    id: string // DiscordID
    count: number // Count of RP's
    banned: boolean
}

export let players: Collection<Player>;
export let rpUsers: Collection<RpUsers>;

export async function init() {
    await mongo.connect()
    const db = mongo.db("flamingo")
    players = db.collection<Player>("players")
    players = db.collection<RpUsers>("rpusers")

    return "Successfully connected to MongoDB"
}
