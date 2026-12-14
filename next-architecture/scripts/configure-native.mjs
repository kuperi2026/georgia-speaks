import { readFile, writeFile, access } from 'node:fs/promises';
const has = file=>access(file).then(()=>true,()=>false);
const plist='ios/App/App/Info.plist';
const manifest='android/app/src/main/AndroidManifest.xml';
let projects=0;
if(await has(plist)){
 let s=await readFile(plist,'utf8');
 const desc=[
  ['NSLocationWhenInUseUsageDescription','Georgia Speaks uses your location to play stories near selected tour stops.'],
  ['NSLocationAlwaysAndWhenInUseUsageDescription','During a tour, background location lets Georgia Speaks play nearby stories while the screen is locked.']
 ];
 for(const [key,v] of desc){
  if(!s.includes(`<key>${key}</key>`))s=s.replace(/<\/dict>(?=\s*<\/plist>)/,`\t<key>${key}</key>\n\t<string>${v}</string>\n</dict>`);
 }
 if(!s.includes('<key>UIBackgroundModes</key>')){
  s=s.replace(/<\/dict>(?=\s*<\/plist>)/,'\t<key>UIBackgroundModes</key>\n\t<array><string>location</string><string>audio</string></array>\n</dict>');
 }else{
  s=s.replace(/(<key>UIBackgroundModes<\/key>\s*<array>)([\s\S]*?)(<\/array>)/,(_,a,body,z)=>a+body+['location','audio'].filter(v=>!body.includes(`<string>${v}</string>`)).map(v=>`<string>${v}</string>`).join('')+z);
 }
 await writeFile(plist,s);projects++;
}
if(await has(manifest)){
 let s=await readFile(manifest,'utf8');
 if(!s.includes('xmlns:tools='))s=s.replace('<manifest','<manifest xmlns:tools="http://schemas.android.com/tools"',);
 const name='com.equimaps.capacitor_background_geolocation.BackgroundGeolocationService';
 if(!s.includes(name)){
  s=s.replace('</application>',`    <service android:name="${name}" android:exported="false" tools:replace="android:exported" />\n    </application>`);
 }
 await writeFile(manifest,s);projects++;
}
if(!projects)throw new Error('No native project found; run npx cap add android and/or npx cap add ios first.');
console.log('Configured native project(s):',projects);
