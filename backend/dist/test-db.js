"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = __importDefault(require("./db"));
async function test() {
    try {
        console.log('Testing connection...');
        const users = await db_1.default.user.findMany();
        console.log('✅ Connection successful. Users count:', users.length);
        process.exit(0);
    }
    catch (err) {
        console.error('❌ Connection failed:', err);
        process.exit(1);
    }
}
test();
