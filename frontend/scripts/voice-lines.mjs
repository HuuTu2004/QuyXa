import ts from 'typescript'
import {readFileSync} from 'node:fs'

function parse(path){
  const text=readFileSync(new URL('../src/'+path,import.meta.url),'utf8')
  return ts.createSourceFile(path,text,ts.ScriptTarget.Latest,true)
}
function walk(node,visit){
  visit(node)
  ts.forEachChild(node,child=>walk(child,visit))
}
function choices(expr){
  if(ts.isConditionalExpression(expr))return [...choices(expr.whenTrue),...choices(expr.whenFalse)]
  return ts.isStringLiteral(expr)?[expr.text]:[]
}

// Derive the recording list directly from dialogue, never from tutorial UI.
export function voiceLines(){
  const lines={intro:{},estate:{}}
  walk(parse('estate/story.ts'),node=>{
    if(ts.isCallExpression(node)&&node.expression.getText()==='this.say'){
      const [speaker,words]=node.arguments
      for(const text of choices(words))lines.estate[text]=speaker.text
    }
    if(ts.isVariableDeclaration(node)&&node.name.getText()==='memory'){
      for(const text of choices(node.initializer))lines.estate[text]=''
    }
  })
  walk(parse('intro/direction.ts'),node=>{
    if(ts.isVariableDeclaration(node)&&node.name.getText()==='letterLine'&&ts.isStringLiteral(node.initializer)){
      lines.intro[node.initializer.text]=''
    }
    if(ts.isObjectLiteralExpression(node)){
      const fields=new Map(node.properties.filter(ts.isPropertyAssignment).map(property=>[property.name.getText(),property.initializer]))
      const speaker=fields.get('speaker'),line=fields.get('text')
      if(speaker&&line&&ts.isStringLiteral(speaker)&&ts.isStringLiteral(line))lines.intro[line.text]=speaker.text
    }
  })
  walk(parse('lobby/hall.ts'),node=>{
    if(ts.isStringLiteral(node)&&node.text.startsWith('Lại là chậu lửa'))lines.estate[node.text]=''
  })
  walk(parse('estate/echoes.ts'),node=>{
    if(!ts.isArrayLiteralExpression(node))return
    const [speaker,words]=node.elements
    if(ts.isStringLiteral(speaker)&&ts.isStringLiteral(words))lines.estate[words.text]=speaker.text
  })
  return lines
}
if(process.argv[1]?.endsWith('voice-lines.mjs'))console.log(JSON.stringify(voiceLines()))

