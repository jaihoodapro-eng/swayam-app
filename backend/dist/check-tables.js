"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@libsql/client");
const path_1 = __importDefault(require("path"));
async function test() {
    const dbPath = path_1.default.resolve(process.cwd(), 'dev.db');
    console.log('DB Path:', dbPath);
    const client = (0, client_1.createClient)({ url: `file:${dbPath}` });
    try {
        console.log('Checking tables...');
        const result = await client.execute("SELECT name FROM sqlite_master WHERE type='table';");
        console.log('Tables:', result.rows.map(r => r.name));
        for (const table of ['User', 'Campaign', 'Submission']) {
            try {
                const count = await client.execute(`SELECT COUNT(*) as count FROM ${table}`);
                console.log(`✅ Table ${table} exists. Count:`, count.rows[0].count);
            }
            catch (e) {
                console.error(`❌ Table ${table} error:`, e.message);
            }
        }
    }
    catch (err) {
        console.error('❌ Error:', err.message);
    }
}
test();
