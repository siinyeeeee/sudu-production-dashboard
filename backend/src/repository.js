import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { ApiError } from './domain.js';
export function openRepository(path) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY, productName TEXT NOT NULL, quantity INTEGER NOT NULL CHECK(quantity > 0),
      status TEXT NOT NULL CHECK(status IN ('Pending','In Progress','Completed')),
      dueDate TEXT NOT NULL, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_orders_due ON orders(dueDate,id);
    CREATE INDEX IF NOT EXISTS idx_orders_status_due ON orders(status,dueDate,id);`);
  const get = id => db.prepare('SELECT * FROM orders WHERE id=?').get(id);
  return {
    get,
    create(data) {
      const id = randomUUID(), now = new Date().toISOString();
      db.prepare('INSERT INTO orders VALUES (?,?,?,?,?,?,?)').run(id,data.productName,data.quantity,'Pending',data.dueDate,now,now);
      return get(id);
    },
    list({page,limit,status,search}) {
      const clauses=[], args=[];
      if(status){clauses.push('status=?');args.push(status);}
      if(search){clauses.push('(instr(lower(productName),lower(?))>0 OR instr(lower(id),lower(?))>0)');args.push(search,search);}
      const where=clauses.length?' WHERE '+clauses.join(' AND '):'';
      const total=db.prepare('SELECT COUNT(*) AS n FROM orders'+where).get(...args).n;
      const items=db.prepare('SELECT * FROM orders'+where+' ORDER BY dueDate,id LIMIT ? OFFSET ?').all(...args,limit,(page-1)*limit);
      return {items,total,page,limit};
    },
    stats(){
      const result={total:0,Pending:0,'In Progress':0,Completed:0};
      for(const row of db.prepare('SELECT status,COUNT(*) AS n FROM orders GROUP BY status').all()){result[row.status]=row.n;result.total+=row.n;}
      return result;
    },
    update(id,expected,status){
      const result=db.prepare('UPDATE orders SET status=?, updatedAt=? WHERE id=? AND status=?').run(status,new Date().toISOString(),id,expected);
      if(!result.changes) throw new ApiError(409,'Order changed. Refresh and try again.');
      return get(id);
    },
    close(){db.close();}
  };
}
