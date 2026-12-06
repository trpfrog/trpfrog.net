import { Parser, jaModel } from 'budoux'

const parser = new Parser(jaModel)

/** BudouX で文節に分け、括弧と + の前後でも改行できるようにする */
export function splitIntoPhrases(text: string): string[] {
  const separator = '<%FORCE-BREAK%>'
  return parser
    .parse(text)
    .join(separator)
    .replaceAll('+', `${separator}+${separator}`)
    .replaceAll('(' + separator, '(')
    .replaceAll(separator + ')', ')')
    .replaceAll('(', separator + '(')
    .replaceAll(')', ')' + separator)
    .replaceAll(' ', ' ') // &nbsp;
    .split(separator)
    .filter(Boolean)
}
