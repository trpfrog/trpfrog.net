// ツイート検索は作り直し中のため、/tweets 以下はすべてこの文言を返す。
// 元の実装は app/_tweets にある。
export function GET() {
  return new Response('Under construction...', {
    headers: { 'Content-Type': 'text/plain; charset=UTF-8' },
  })
}
