import * as fs from 'fs';
import * as path from 'path';

/**
 * UTILITY: CleanupManager
 * PURPOSE: Maintains a cumulative, idempotent SQL script for manual cleanup of test data.
 * 
 * DESIGN:
 * - Append-only: New IDs are added to the end of the file.
 * - Idempotent: Uses standard DELETE which doesn't fail if the record is missing.
 * - Centralized: One file to rule them all (MASTER_CLEANUP.sql).
 */
export class CleanupManager {
    private static readonly FILE_PATH = path.resolve(__dirname, '../../MASTER_CLEANUP.sql');

    /**
     * METHOD: appendUserCleanup
     * WHAT IT DOES: Appends SQL commands to delete a specific user and their related data.
     */
    static appendUserCleanup(userId: string, phoneNumber: string) {
        const timestamp = new Date().toLocaleString();
        
        let sql = `\n-- [${timestamp}] User: ${phoneNumber}\n`;
        sql += `BEGIN;\n`;
        
        // Order matters for Foreign Key constraints (KYC/Subs first, then User)
        sql += `  DELETE FROM "UserKyc" WHERE "UserId" = '${userId}';\n`;
        sql += `  DELETE FROM "Subscriptions" WHERE "CustomerId" = '${userId}';\n`;
        sql += `  DELETE FROM "Users" WHERE "Id" = '${userId}';\n`;
        
        sql += `COMMIT;\n`;

        this.ensureFileExists();
        fs.appendFileSync(this.FILE_PATH, sql);
    }

    /**
     * METHOD: ensureFileExists
     * WHAT IT DOES: Creates the file with a header if it doesn't already exist.
     */
    private static ensureFileExists() {
        if (!fs.existsSync(this.FILE_PATH)) {
            const header = `-- ==================================================\n` +
                           `-- MASTER TEST CLEANUP SCRIPT (APPEND-ONLY)\n` +
                           `-- Use this script to manually clean up staging data.\n` +
                           `-- ==================================================\n\n` +
                           `SET client_min_messages TO WARNING; -- Suppress "not found" notices\n`;
            fs.writeFileSync(this.FILE_PATH, header);
        }
    }
}
