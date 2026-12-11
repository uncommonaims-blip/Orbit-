// Build-time shim only. Production files never load this namespace.
function installPreviewStorage(){
  if(window.__orbitPreviewStorage)return;
  window.__orbitPreviewStorage=true;
  const prefix='orbit-preview:';
  for(const name of ['localStorage','sessionStorage']){
    const storage=window[name];
    const keys=()=>Object.keys(storage).filter(k=>k.startsWith(prefix));
    const methods={
      getItem:key=>storage.getItem(prefix+String(key)),
      setItem:(key,value)=>storage.setItem(prefix+String(key),String(value)),
      removeItem:key=>storage.removeItem(prefix+String(key)),
      clear:()=>keys().forEach(k=>storage.removeItem(k)),
      key:index=>keys()[Number(index)]?.slice(prefix.length)??null
    };
    const proxy=new Proxy(Object.create(Storage.prototype),{
      get:(_,key)=>key==='length'?keys().length:key in methods?methods[key]:typeof key==='string'?storage.getItem(prefix+key)??undefined:undefined,
      set:(_,key,value)=>{methods.setItem(key,value);return true;},
      deleteProperty:(_,key)=>{methods.removeItem(key);return true;},
      has:(_,key)=>key in methods||key==='length'||keys().includes(prefix+key),
      ownKeys:()=>keys().map(k=>k.slice(prefix.length)),
      getOwnPropertyDescriptor:(_,key)=>storage.getItem(prefix+key)===null?undefined:{configurable:true,enumerable:true,writable:true,value:methods.getItem(key)}
    });
    Object.defineProperty(window,name,{get:()=>proxy,configurable:true});
  }
  // The embedded creature workshop is a same-origin srcdoc realm. Inject before
  // its first script too, so workshop preferences cannot touch production.
  const descriptor=Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype,'srcdoc');
  Object.defineProperty(HTMLIFrameElement.prototype,'srcdoc',{
    ...descriptor,
    set(html){
      const script='<script>('+installPreviewStorage.toString()+')();<'+ '/script>';
      descriptor.set.call(this,script+html);
    }
  });
}
installPreviewStorage();
