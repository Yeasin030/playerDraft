import mysql from 'mysql2/promise';

// Initialize MySQL connection pool
function getPool(): mysql.Pool {
  const globalAny = globalThis as any;
  if (!globalAny.__mysqlPool) {
    if (process.env.DB_HOST && (process.env.DB_PASSWORD !== undefined)) {
      globalAny.__mysqlPool = mysql.createPool({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT) || 3306,
        user: process.env.DB_USERNAME || process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || process.env.DB_DATABASE || 'player_draft',
        waitForConnections: true,
        connectionLimit: 10,
        enableKeepAlive: true,
        keepAliveInitialDelay: 0,
      });
    } else if (process.env.DATABASE_URL) {
      globalAny.__mysqlPool = mysql.createPool(process.env.DATABASE_URL);
    } else {
      globalAny.__mysqlPool = mysql.createPool({
        host: '127.0.0.1',
        port: 3306,
        user: 'root',
        password: '',
        database: 'player_draft',
        waitForConnections: true,
        connectionLimit: 10,
      });
    }
  }
  return globalAny.__mysqlPool;
}

export function serialize<T>(data: T): T {
  if (data === null || data === undefined) return data;
  return JSON.parse(
    JSON.stringify(data, (key, value) => {
      if (typeof value === 'bigint') {
        return Number(value);
      }
      return value;
    })
  );
}

function normalizeRow(row: any) {
  if (!row) return row;
  const normalized: any = {};
  for (const [k, v] of Object.entries(row)) {
    if (typeof v === 'bigint') {
      normalized[k] = Number(v);
    } else {
      normalized[k] = v;
    }
  }
  return normalized;
}

function normalizeRows(rows: any[]) {
  return (rows || []).map(normalizeRow);
}

function createModelMethods(tableName: string, executor: { query: (sql: string, params?: any[]) => Promise<any> }) {
  return {
    async findMany(options: any = {}) {
      let sql = `SELECT * FROM \`${tableName}\``;
      const params: any[] = [];
      const whereClauses: string[] = [];

      if (options.where) {
        for (const [key, val] of Object.entries(options.where)) {
          if (val === null) {
            whereClauses.push(`\`${key}\` IS NULL`);
          } else if (typeof val === 'object' && val !== null) {
            const opObj: any = val;
            if ('not' in opObj) {
              if (opObj.not === null) {
                whereClauses.push(`\`${key}\` IS NOT NULL`);
              } else {
                whereClauses.push(`\`${key}\` != ?`);
                params.push(opObj.not);
              }
            } else if ('in' in opObj) {
              const list = opObj.in as any[];
              if (list.length === 0) {
                whereClauses.push('1 = 0');
              } else {
                whereClauses.push(`\`${key}\` IN (${list.map(() => '?').join(',')})`);
                params.push(...list);
              }
            }
          } else {
            whereClauses.push(`\`${key}\` = ?`);
            params.push(val);
          }
        }
      }

      if (whereClauses.length > 0) {
        sql += ` WHERE ` + whereClauses.join(' AND ');
      }

      if (options.orderBy) {
        const orderArr = Array.isArray(options.orderBy) ? options.orderBy : [options.orderBy];
        const orders: string[] = [];
        for (const ord of orderArr) {
          for (const [col, dir] of Object.entries(ord)) {
            orders.push(`\`${col}\` ${String(dir).toUpperCase()}`);
          }
        }
        if (orders.length > 0) {
          sql += ` ORDER BY ` + orders.join(', ');
        }
      }

      if (options.take) {
        sql += ` LIMIT ${Number(options.take)}`;
      }

      const [rows] = await executor.query(sql, params);
      const items = normalizeRows(rows as any[]);

      // Handle relations for specific models
      if (options.include) {
        for (const item of items) {
          await populateIncludes(tableName, item, options.include, executor);
        }
      }

      return items;
    },

    async findFirst(options: any = {}) {
      const items = await this.findMany({ ...options, take: 1 });
      return items[0] || null;
    },

    async findUnique(options: any) {
      if (!options?.where) return null;
      return await this.findFirst(options);
    },

    async count(options: any = {}) {
      let sql = `SELECT COUNT(*) as count FROM \`${tableName}\``;
      const params: any[] = [];
      const whereClauses: string[] = [];

      if (options.where) {
        for (const [key, val] of Object.entries(options.where)) {
          if (val === null) {
            whereClauses.push(`\`${key}\` IS NULL`);
          } else {
            whereClauses.push(`\`${key}\` = ?`);
            params.push(val);
          }
        }
      }

      if (whereClauses.length > 0) {
        sql += ` WHERE ` + whereClauses.join(' AND ');
      }

      const [rows]: any = await executor.query(sql, params);
      return Number(rows[0]?.count || 0);
    },

    async aggregate(options: any = {}) {
      if (options._max) {
        const key = Object.keys(options._max)[0];
        const [rows]: any = await executor.query(`SELECT MAX(\`${key}\`) as maxVal FROM \`${tableName}\``);
        return {
          _max: {
            [key]: rows[0]?.maxVal !== null ? Number(rows[0].maxVal) : null,
          },
        };
      }
      return { _max: {} };
    },

    async create(options: { data: any; include?: any }) {
      const keys = Object.keys(options.data);
      const vals = Object.values(options.data);
      const placeholders = keys.map(() => '?').join(', ');
      const sql = `INSERT INTO \`${tableName}\` (${keys.map((k) => `\`${k}\``).join(', ')}) VALUES (${placeholders})`;

      const [res]: any = await executor.query(sql, vals);
      const insertId = res.insertId;

      const [rows]: any = await executor.query(`SELECT * FROM \`${tableName}\` WHERE id = ?`, [insertId]);
      const created = normalizeRow(rows[0]);

      if (options.include) {
        await populateIncludes(tableName, created, options.include, executor);
      }

      return created;
    },

    async update(options: { where: any; data: any; include?: any }) {
      const whereKey = Object.keys(options.where)[0];
      const whereVal = options.where[whereKey];

      const dataKeys = Object.keys(options.data);
      const dataVals = Object.values(options.data);
      const setClauses = dataKeys.map((k) => `\`${k}\` = ?`).join(', ');
      const sql = `UPDATE \`${tableName}\` SET ${setClauses} WHERE \`${whereKey}\` = ?`;

      await executor.query(sql, [...dataVals, whereVal]);

      const [rows]: any = await executor.query(`SELECT * FROM \`${tableName}\` WHERE \`${whereKey}\` = ?`, [whereVal]);
      const updated = normalizeRow(rows[0]);

      if (options.include) {
        await populateIncludes(tableName, updated, options.include, executor);
      }

      return updated;
    },

    async updateMany(options: { where?: any; data: any }) {
      const dataKeys = Object.keys(options.data);
      const dataVals = Object.values(options.data);
      const setClauses = dataKeys.map((k) => `\`${k}\` = ?`).join(', ');
      let sql = `UPDATE \`${tableName}\` SET ${setClauses}`;
      const params: any[] = [...dataVals];

      if (options.where) {
        const whereClauses: string[] = [];
        for (const [key, val] of Object.entries(options.where)) {
          if (val === null) {
            whereClauses.push(`\`${key}\` IS NULL`);
          } else if (typeof val === 'object' && val !== null) {
            const opObj: any = val;
            if ('not' in opObj) {
              if (opObj.not === null) {
                whereClauses.push(`\`${key}\` IS NOT NULL`);
              } else {
                whereClauses.push(`\`${key}\` != ?`);
                params.push(opObj.not);
              }
            }
          } else {
            whereClauses.push(`\`${key}\` = ?`);
            params.push(val);
          }
        }
        if (whereClauses.length > 0) {
          sql += ` WHERE ` + whereClauses.join(' AND ');
        }
      }

      const [res]: any = await executor.query(sql, params);
      return { count: res.affectedRows || 0 };
    },

    async delete(options: { where: any }) {
      const whereKey = Object.keys(options.where)[0];
      const whereVal = options.where[whereKey];
      const [rows]: any = await executor.query(`SELECT * FROM \`${tableName}\` WHERE \`${whereKey}\` = ?`, [whereVal]);
      const existing = normalizeRow(rows[0]);
      await executor.query(`DELETE FROM \`${tableName}\` WHERE \`${whereKey}\` = ?`, [whereVal]);
      return existing;
    },

    async deleteMany(options: { where?: any } = {}) {
      let sql = `DELETE FROM \`${tableName}\``;
      const params: any[] = [];
      if (options.where) {
        const whereClauses: string[] = [];
        for (const [key, val] of Object.entries(options.where)) {
          whereClauses.push(`\`${key}\` = ?`);
          params.push(val);
        }
        if (whereClauses.length > 0) {
          sql += ` WHERE ` + whereClauses.join(' AND ');
        }
      }
      const [res]: any = await executor.query(sql, params);
      return { count: res.affectedRows || 0 };
    },
  };
}

async function populateIncludes(tableName: string, item: any, include: any, executor: { query: any }) {
  if (!item || !include) return;

  if (tableName === 'users') {
    if (include.teams) {
      const [tRows]: any = await executor.query(`SELECT * FROM teams WHERE manager_id = ?`, [item.id]);
      item.teams = normalizeRows(tRows);
    }
  } else if (tableName === 'categories') {
    if (include.players) {
      const [pRows]: any = await executor.query(`SELECT id, status FROM players WHERE category_id = ?`, [item.id]);
      item.players = normalizeRows(pRows);
    }
  } else if (tableName === 'teams') {
    if (include.users && item.manager_id) {
      const [uRows]: any = await executor.query(`SELECT * FROM users WHERE id = ?`, [item.manager_id]);
      item.users = normalizeRow(uRows[0]) || null;
    }
    if (include.players_players_sold_to_team_idToteams) {
      const [pRows]: any = await executor.query(`SELECT * FROM players WHERE sold_to_team_id = ?`, [item.id]);
      const players = normalizeRows(pRows);
      if (include.players_players_sold_to_team_idToteams.include?.categories) {
        for (const p of players) {
          if (p.category_id) {
            const [cRows]: any = await executor.query(`SELECT * FROM categories WHERE id = ?`, [p.category_id]);
            p.categories = normalizeRow(cRows[0]) || null;
          }
        }
      }
      item.players_players_sold_to_team_idToteams = players;
    }
  } else if (tableName === 'players') {
    if (include.categories && item.category_id) {
      const [cRows]: any = await executor.query(`SELECT * FROM categories WHERE id = ?`, [item.category_id]);
      item.categories = normalizeRow(cRows[0]) || null;
    }
    if (include.teams_players_sold_to_team_idToteams && item.sold_to_team_id) {
      const [tRows]: any = await executor.query(`SELECT * FROM teams WHERE id = ?`, [item.sold_to_team_id]);
      item.teams_players_sold_to_team_idToteams = normalizeRow(tRows[0]) || null;
    }
    if (include.teams_players_current_highest_bidder_idToteams && item.current_highest_bidder_id) {
      const [tRows]: any = await executor.query(`SELECT * FROM teams WHERE id = ?`, [item.current_highest_bidder_id]);
      item.teams_players_current_highest_bidder_idToteams = normalizeRow(tRows[0]) || null;
    }
  } else if (tableName === 'bids') {
    if (include.teams && item.team_id) {
      const [tRows]: any = await executor.query(`SELECT * FROM teams WHERE id = ?`, [item.team_id]);
      item.teams = normalizeRow(tRows[0]) || null;
    }
    if (include.players && item.player_id) {
      const [pRows]: any = await executor.query(`SELECT * FROM players WHERE id = ?`, [item.player_id]);
      item.players = normalizeRow(pRows[0]) || null;
    }
  }
}

function buildClient(executor: { query: (sql: string, params?: any[]) => Promise<any> }) {
  return {
    categories: createModelMethods('categories', executor),
    users: createModelMethods('users', executor),
    teams: createModelMethods('teams', executor),
    players: createModelMethods('players', executor),
    auction_states: createModelMethods('auction_states', executor),
    bids: createModelMethods('bids', executor),
  };
}

const pool = getPool();
const baseClient = buildClient(pool);

export const prisma = {
  ...baseClient,
  async $transaction<T>(fn: (tx: any) => Promise<T>): Promise<T> {
    const conn = await pool.getConnection();
    await conn.beginTransaction();
    try {
      const txClient = buildClient(conn);
      const result = await fn(txClient);
      await conn.commit();
      return result;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },
};
