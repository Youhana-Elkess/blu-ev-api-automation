/**
 * FILE: db.client.ts
 * PURPOSE: Directly connects to the PostgreSQL database so tests can verify the true state of data.
 * 
 * HOW TO WRITE A NEW METHOD:
 * 1. Write an async function: `async getSomething(id: string)`
 * 2. Write your SQL query: `const res = await this.query('SELECT * FROM "Table" WHERE "Id" = $1', [id]);`
 * 3. Return the exact value you want to assert against.
 */
import { Pool } from 'pg';

export class DbClient {
  private pool: Pool;

  /**
   * METHOD: constructor
   * WHAT IT DOES: Initializes the PostgreSQL connection pool using the provided connection string.
   */
  constructor(connectionString: string) {
    this.pool = new Pool({
      connectionString: connectionString,
    });
  }

  /**
   * METHOD: query
   * WHAT IT DOES: Executes a raw SQL query safely with parameters to prevent SQL injection.
   */
  async query(text: string, params?: any[]) {
    const start = Date.now();
    const res = await this.pool.query(text, params);
    const duration = Date.now() - start;
    // console.log('executed query', { text, duration, rows: res.rowCount });
    return res;
  }

  /**
   * METHOD: close
   * WHAT IT DOES: Shuts down the database connection pool cleanly. Essential for test teardown.
   */
  async close() {
    await this.pool.end();
  }

  /**
   * METHOD: getInvoiceStatus
   * WHAT IT DOES: Helper to quickly fetch an invoice's status from the DB.
   */
  async getInvoiceStatus(invoiceId: string): Promise<number | null> {
    const res = await this.query('SELECT "Status" FROM "Invoices" WHERE "Id" = $1', [invoiceId]);
    return res.rows.length > 0 ? res.rows[0].Status : null;
  }
}
