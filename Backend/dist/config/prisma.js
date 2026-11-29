"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_dns_1 = __importDefault(require("node:dns"));
// Resilient public DNS fallback for cloud/Neon database connections when local hotspot DNS refuses queries
try {
    node_dns_1.default.setServers(["8.8.8.8", "1.1.1.1"]);
    const origLookup = node_dns_1.default.lookup;
    node_dns_1.default.lookup = function (hostname, options, callback) {
        const cb = typeof options === "function" ? options : callback;
        const opt = typeof options === "object" ? options : {};
        node_dns_1.default.resolve4(hostname, (err, addrs) => {
            if (!err && addrs && addrs.length > 0) {
                if (opt && opt.all) {
                    cb(null, addrs.map((a) => ({ address: a, family: 4 })));
                }
                else {
                    cb(null, addrs[0], 4);
                }
            }
            else {
                origLookup(hostname, options, cb);
            }
        });
    };
}
catch {
    // Ignore fallback if in restricted env
}
const client_1 = require("@prisma/client");
const pg_1 = require("pg");
const adapter_pg_1 = require("@prisma/adapter-pg");
const dotenv = __importStar(require("dotenv"));
dotenv.config();
const connectionString = `${process.env.DATABASE_URL}`;
const pool = new pg_1.Pool({
    connectionString,
    max: parseInt(process.env.DB_POOL_MAX || "30", 10),
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000, // 10s resilient timeout for serverless Neon cold starts
});
const adapter = new adapter_pg_1.PrismaPg(pool);
// In production, suppress verbose query logs to prevent performance degradation and log pollution
const logLevels = process.env.DEBUG_QUERIES === "true"
    ? ["query", "info", "warn", "error"]
    : ["error", "warn"];
const prisma = new client_1.PrismaClient({
    adapter,
    log: logLevels,
});
exports.default = prisma;
