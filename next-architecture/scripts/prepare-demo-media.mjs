import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'

const revisions = {}
for (const stop of ['tbilisi','mtskheta','zhinvali']) {
  for (const language of ['en','ru','fr','ka']) {
    const path = `/demo/${stop}/${language}.mp3`
    revisions[path] = createHash('sha256').update(await readFile('public'+path)).digest('hex').slice(0, 24)
  }
}
await writeFile('src/lib/demo-media.json', JSON.stringify(revisions,null,2)+'\n')
