import { Parser, jaModel } from 'budoux'

import { parseUsingBudouxParser } from './wordSplit/common'

const parser = new Parser(jaModel)

/** BudouX で文節に分け、括弧と + の前後でも改行できるようにする */
export function splitIntoPhrases(text: string): string[] {
  return parseUsingBudouxParser(t => parser.parse(t), text)
}
