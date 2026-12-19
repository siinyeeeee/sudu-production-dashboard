import { mkdirSync } from 'node:fs';
import { dirname,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openRepository } from './repository.js';
import { createService } from './service.js';
const path=process.env.DB_PATH||fileURLToPath(new URL('../data/orders.sqlite',import.meta.url));
mkdirSync(dirname(resolve(path)),{recursive:true});
const repo=openRepository(path), service=createService(repo);
if(repo.stats().total===0){
  for(const [name,quantity,days,status] of [['Steel Bracket',500,2,'Pending'],['Motor Housing',120,4,'In Progress'],['Control Panel',80,8,'Completed'],['Gear Assembly',250,12,'Pending']]){
    const dueDate=new Date(Date.now()+days*86400000).toISOString().slice(0,10);
    const order=service.create({productName:name,quantity,dueDate});
    if(status!=='Pending') service.update(order.id,{status:'In Progress'});
    if(status==='Completed') service.update(order.id,{status:'Completed'});
  }
  console.log('Created four sample orders.');
}else console.log('Database already contains orders; seed skipped.');
repo.close();
