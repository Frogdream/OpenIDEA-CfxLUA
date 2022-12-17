var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
import { MongoClient } from "mongodb";
const connectionString = process.env.MONGODB_URI != null ? process.env.MONGODB_URI : "mongodb://127.0.0.1:27017";
const mongo = new MongoClient(connectionString);
export let players;
export function init() {
    return __awaiter(this, void 0, void 0, function* () {
        yield mongo.connect();
        const db = mongo.db("flamingo");
        players = db.collection("players");
        return "Successfully connected to MongoDB";
    });
}
