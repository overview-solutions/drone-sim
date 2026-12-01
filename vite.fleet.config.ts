import {defineConfig} from 'vite';
import {rm} from 'node:fs/promises';
import {resolve} from 'node:path';
export default defineConfig({base:'./',plugins:[{name:'exclude-legacy-confidential-data',async writeBundle(options){const output=resolve(options.dir??'dist-fleet');for(const path of ['gis/dock-assets.json','gis/ohio-missions','gis/ohio-dock-mission-drafts.zip'])await rm(resolve(output,path),{recursive:true,force:true});}}],build:{outDir:'dist-fleet',rollupOptions:{input:'ohio.html'}}});
