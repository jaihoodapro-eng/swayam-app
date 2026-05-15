"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const adapter_libsql_1 = require("@prisma/adapter-libsql");
const client_2 = require("@libsql/client");
const path_1 = __importDefault(require("path"));
// Use an absolute path for the database file to ensure it's found regardless of where the process starts
const dbPath = path_1.default.resolve(process.cwd(), 'dev.db');
console.log('📡 Database path:', dbPath);
const libsql = (0, client_2.createClient)({
    url: `file:${dbPath}`,
});
// @ts-ignore
const adapter = new adapter_libsql_1.PrismaLibSql(libsql);
const prisma = new client_1.PrismaClient({ adapter });
exports.default = prisma;
