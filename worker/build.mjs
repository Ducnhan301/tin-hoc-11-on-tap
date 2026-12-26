// node worker/build.mjs /path/to/original-worker.js > /path/to/combined.mjs
import { readFileSync } from 'node:fs';
const quiz = readFileSync(new URL('./quiz.mjs', import.meta.url), 'utf8').replace('export async function handleQuiz', 'async function handleQuiz');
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
