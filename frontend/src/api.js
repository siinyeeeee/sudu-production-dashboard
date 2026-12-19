export async function request(path,options={}) {
  const response=await fetch('/api'+path,{...options,headers:{'Content-Type':'application/json',...options.headers}});
  const data=await response.json().catch(()=>null);
  if(!response.ok) throw new Error(data?.error||`Request failed (${response.status}).`);
  return data;
}
