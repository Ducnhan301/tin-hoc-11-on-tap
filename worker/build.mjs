// node worker/build.mjs /path/to/original-worker.js > /path/to/combined.mjs
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
const load = name => readFileSync(new URL('../' + name, import.meta.url));
const window = {};
for (const subject of ['tin-hoc', 'toan', 'lich-su', 'hoa-hoc', 'tieng-anh']) {
  runInNewContext(load('data/' + subject + '.js').toString(), { window });
}
const hashes = new Set();
for (const { questions } of window.examData) {
  for (const q of questions) {
    const pictures = (q.contextBlocks || []).filter(b => b.type === 'image');
    if (!pictures.length) continue;
    const urls = pictures.map(({ src }) => {
      if (!/^data\/img\/[\w-]+\.png$/i.test(src)) throw new Error('Ảnh ngoài kho đề');
      return 'data:image/png;base64,' + load(src).toString('base64');
    });
    hashes.add(createHash('sha256').update(urls.join('|')).digest('base64'));
  }
}
const quiz = readFileSync(new URL('./quiz.mjs', import.meta.url), 'utf8').replace('/* DIAGRAMS */ []',JSON.stringify([...hashes])).replace('export async function handleQuiz', 'async function handleQuiz');
let src = readFileSync(process.argv[2], 'utf8').replaceAll('\r\n', '\n');
function change(from, to) {
  if (src.split(from).length !== 2) throw new Error('Worker nguồn khác phiên bản đính kèm. Hãy đối chiếu mã trước khi ghép.');
  src = src.replace(from, () => to);
}
change('async function checkTurnstile(request, env, origin, token) {',
  'async function checkTurnstile(request, env, origin, token, action = "acrux_proxy") {');
change('return result.action === "acrux_proxy";', 'return result.action === action;');
change('var index_default = {', quiz + '\nvar index_default = {');
const preflight = '    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });';
change(preflight, preflight + `
    if (url.pathname.startsWith("/quiz/")) {
      return handleQuiz(request, env, origin, cors, {
        json, limited, mintProof, readValidProof, checkTurnstile, upstreamConfig, allowedModels
      });
    }`);
process.stdout.write(src);
