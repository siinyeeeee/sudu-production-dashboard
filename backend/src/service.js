import { ApiError, validateOrder, validateTransition, priority, listOptions } from './domain.js';
export function createService(repo) {
  const decorate = order => ({...order, priorityScore:priority(order)});
  return {
    create(body){return decorate(repo.create(validateOrder(body)));},
    list(query){const result=repo.list(listOptions(query));return {...result,items:result.items.map(decorate)};},
    stats(){return repo.stats();},
    update(id,body){const current=repo.get(id);if(!current) throw new ApiError(404,'Order not found.');const next=body?.status;validateTransition(current.status,next);return decorate(next===current.status?current:repo.update(id,current.status,next));}
  };
}
