// One content revision for the whole ES module tree, including dynamic imports.
import {createHash} from 'node:crypto';
import {mkdir,readdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,join,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

export async function prepareSite(source=resolve('dist')){
  const paths=(await readdir(source,{recursive:true,withFileTypes:true}))
    .filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name).slice(source.length+1).split(sep).join('/')).sort();
  const files=new Map(await Promise.all(paths.map(async name=>[name,await readFile(join(source,name))])));
  const hash=createHash('sha256');
  for(const [name,bytes] of files)hash.update(JSON.stringify([name,bytes.length])).update(bytes);
  const revision=hash.digest('hex').slice(0,20);
  const prefix='assets/'+revision+'/';
  const index=files.get('index.html').toString()
    .replaceAll(/(href|src)="\.\/([^"]+)"/g,(_,attr,file)=>{
      if(!files.has(file))throw Error('Missing site asset '+file);
      return attr+'="./'+prefix+file+'"';
    })
    .replace('<head>','<head><meta name="hiyori-revision" content="'+revision+'">');
  // Keep old unversioned resource URLs usable by earlier open tabs and credit links.
  for(const name of paths){
    if(name!=='index.html')files.set(prefix+name,files.get(name));
  }
  files.set('index.html',Buffer.from(index));
  files.set('version.json',Buffer.from(JSON.stringify({revision})));
  return {revision,files};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {files,revision}=await prepareSite();
  const target=resolve(process.argv[2]||join('artifacts','pages-'+revision));
  await mkdir(target,{recursive:true});
  if((await readdir(target)).length)throw Error('Choose an empty output directory: '+target);
  const directories=new Set([...files.keys()].map(name=>dirname(join(target,name))));
  await Promise.all([...directories].map(dir=>mkdir(dir,{recursive:true})));
  await Promise.all([...files].map(([name,data])=>writeFile(join(target,name),data,{flag:'wx'})));
  console.log('Packaged '+revision+' in '+target);
}
