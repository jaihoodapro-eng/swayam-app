"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@libsql/client");
const path_1 = __importDefault(require("path"));
const dbPath = path_1.default.resolve(process.cwd(), 'dev.db');
const client = (0, client_1.createClient)({ url: `file:${dbPath}` });
async function test() {
    try {
        console.log('Testing LibSQL connection...');
        const result = await client.execute('SELECT 1');
        console.log('✅ LibSQL connection successful:', result);
        process.exit(0);
    }
    catch (err) {
        console.error('❌ LibSQL connection failed:', err);
        process.exit(1);
    }
}
test();
