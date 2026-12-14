function runArchitectureScript(code,context){return require("./helpers/runtime.cjs")(vm,fs,code,context)}
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const attrs={},classes=new Set();
const sidebar={classList:{toggle(name,on){on?classes.add(name):classes.delete(name)}}};
const button={setAttribute(name,value){attrs[name]=value},innerHTML:''};
const ctx=vm.createContext({document:{getElementById(id){return id==='sidebar'?sidebar:button},addEventListener(){}},window:{}});
runArchitectureScript(fs.readFileSync('js/core/navigation.js','utf8'),ctx);
ctx.toggleSidebar();assert(classes.has('is-collapsed'));assert.equal(attrs['aria-expanded'],'false');assert.equal(attrs['aria-label'],'Expandir menu principal');
ctx.toggleSidebar();assert(!classes.has('is-collapsed'));assert.equal(attrs['aria-expanded'],'true');assert(button.innerHTML.includes('Recolher menu'));
const html=fs.readFileSync('index.html','utf8');assert(html.includes('id="sidebar-toggle"'));assert(html.includes('href="css/sidebar.css"'));
const css=fs.readFileSync('css/dark-fantasy.css','utf8');
assert(html.includes('href="css/dark-fantasy.css"'));
assert(css.includes('.sidebar {position:sticky;top:0;'));
assert(css.includes('.sidebar.is-collapsed'));
assert(css.includes('@media(max-width:760px)'));
console.log('PASS menu principal: recolher/expandir, acessibilidade e estilos responsivos.');
