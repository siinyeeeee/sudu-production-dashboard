import express from 'express';
import { createService } from './service.js';
import { ApiError } from './domain.js';
export function createApp(repo, staticDir) {
  const app=express(), service=createService(repo);
  app.disable('x-powered-by');
  app.use(express.json({limit:'32kb'}));
  app.get('/api/health',(_req,res)=>res.json({status:'ok'}));
  app.get('/api/orders/stats',(_req,res)=>res.json(service.stats()));
  app.get('/api/orders',(req,res)=>res.json(service.list(req.query)));
  app.post('/api/orders',(req,res)=>{const order=service.create(req.body);res.status(201).location('/api/orders/'+order.id).json(order);});
  app.patch('/api/orders/:id',(req,res)=>res.json(service.update(req.params.id,req.body)));
  app.use('/api',(_req,_res,next)=>next(new ApiError(404,'Endpoint not found.')));
  if(staticDir) app.use(express.static(staticDir));
  app.use((_req,_res,next)=>next(new ApiError(404,'Not found.')));
  app.use((err,_req,res,_next)=>{
    if(err instanceof ApiError) return res.status(err.status).json({error:err.message});
    if(err.type==='entity.parse.failed') return res.status(400).json({error:'Malformed JSON.'});
    if(err.type==='entity.too.large') return res.status(413).json({error:'Request too large.'});
    console.error(err);res.status(500).json({error:'Internal server error.'});
  });
  return app;
}
