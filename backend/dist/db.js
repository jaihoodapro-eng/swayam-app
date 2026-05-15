"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const adapter_libsql_1 = require("@prisma/adapter-libsql");
const path_1 = __importDefault(require("path"));
const dbPath = path_1.default.resolve(process.cwd(), 'dev.db');
const adapter = new adapter_libsql_1.PrismaLibSql({
    url: `file:${dbPath}`,
});
const prisma = new client_1.PrismaClient({ adapter });
exports.default = prisma;
