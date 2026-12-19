import { defineStore } from 'pinia';
import { request } from '../api.js';
export const useOrders=defineStore('orders',{
  state:()=>({items:[],total:0,page:1,limit:10,search:'',status:'',stats:{total:0,Pending:0,'In Progress':0,Completed:0},loading:false,error:'',sequence:0}),
  actions:{
    async load(){
      const seq=++this.sequence;this.loading=true;this.error='';
      try{
        const params=new URLSearchParams({page:String(this.page),limit:String(this.limit),search:this.search});if(this.status)params.set('status',this.status);
        const [data,stats]=await Promise.all([request('/orders?'+params),request('/orders/stats')]);
        if(seq!==this.sequence)return;
        if(this.page>1 && !data.items.length){this.page=Math.max(1,Math.ceil(data.total/this.limit));return await this.load();}
        this.items=data.items;this.total=data.total;this.stats=stats;
      }catch(e){if(seq===this.sequence)this.error=e.message;}finally{if(seq===this.sequence)this.loading=false;}
    },
    async create(data){await request('/orders',{method:'POST',body:JSON.stringify(data)});this.page=1;this.search='';this.status='';await this.load();},
    async advance(order){const status=order.status==='Pending'?'In Progress':'Completed';await request('/orders/'+encodeURIComponent(order.id),{method:'PATCH',body:JSON.stringify({status})});await this.load();}
  }
});
