import { describe, it, expect, beforeEach } from 'vitest'
import Database from 'better-sqlite3'

function buildDb(): Database.Database {
  const db = new Database(':memory:')
  db.exec(`
    CREATE TABLE accounts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      balance REAL NOT NULL DEFAULT 0
    );
  `)
  return db
}

const NET_WORTH_SQL = `
  SELECT COALESCE(SUM(CASE
    WHEN type IN ('credit','loan') THEN -balance
    ELSE balance
  END), 0) AS total FROM accounts
`

describe('net worth SQL', () => {
  let db: Database.Database
  beforeEach(() => {
    db = buildDb()
  })

  it('subtracts credit card debt from assets', () => {
    db.prepare("INSERT INTO accounts (id,name,type,balance) VALUES ('a','Checking','depository',5000)").run()
    db.prepare("INSERT INTO accounts (id,name,type,balance) VALUES ('b','Savings','depository',3000)").run()
    db.prepare("INSERT INTO accounts (id,name,type,balance) VALUES ('c','Visa','credit',1500)").run()
    const row = db.prepare(NET_WORTH_SQL).get() as { total: number }
    expect(row.total).toBe(5000 + 3000 - 1500)
  })

  it('subtracts auto loan balance', () => {
    db.prepare("INSERT INTO accounts (id,name,type,balance) VALUES ('a','Checking','depository',2000)").run()
    db.prepare("INSERT INTO accounts (id,name,type,balance) VALUES ('b','Auto','loan',12000)").run()
    const row = db.prepare(NET_WORTH_SQL).get() as { total: number }
    expect(row.total).toBe(2000 - 12000)
  })

  it('handles empty table', () => {
    const row = db.prepare(NET_WORTH_SQL).get() as { total: number }
    expect(row.total).toBe(0)
  })

  it('counts investment as asset', () => {
    db.prepare("INSERT INTO accounts (id,name,type,balance) VALUES ('a','401k','investment',50000)").run()
    db.prepare("INSERT INTO accounts (id,name,type,balance) VALUES ('b','Visa','credit',2000)").run()
    const row = db.prepare(NET_WORTH_SQL).get() as { total: number }
    expect(row.total).toBe(50000 - 2000)
  })
})
