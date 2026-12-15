import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {concepts, changeConcept, validate} from '../lib/concepts.mjs';

const schema={subjects:[{key:'cs',branches:['程序设计基础','算法']}],kinds:['定义']};
const term=(id,requires=[])=>({id,title:id,requires,related:[],subject:'cs',branch:'程序设计基础',topic:'程序正确性',cross:[],
  kind:'定义',lecture:'',body:'正文',example:'例子',reason:'说明',keywords:''});

test('reject broken references, duplicate or circular edges and invalid lessons',()=>{
  const check=(...items)=>validate(items,[],schema);
  assert.throws(()=>check({...term('x'),cross:['程序设计基础']}),/交叉索引/);
  assert.throws(()=>check({...term('x'),topic:''}),/专题/);
  assert.throws(()=>check({...term('x'),branch:'未知分支'}),/分支/);
  assert.throws(()=>check(term('x'),term('x')),/重复/);
  assert.throws(()=>check(term('x'),{...term('y'),title:'X'}),/同一学科/);
  assert.throws(()=>check(term('x',['x'])),/自身/);
  assert.throws(()=>check(term('x',['y'])),/仍引用/);
  assert.throws(()=>check(term('x',['y']),term('y',['z']),term('z',['x'])),/循环/);
  assert.throws(()=>check({...term('x'),lecture:'missing'}),/讲义/);
  assert.throws(()=>check({...term('x',['y']),related:['y']},term('y')),/已有关系/);
});

test('save, conflict, reference check and delete in an isolated repo',async t=>{
  const root=await mkdtemp(join(tmpdir(),'blog-concepts-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  await mkdir(join(root,'data'));
  await mkdir(join(root,'content/courses/a/b'),{recursive:true});
  await writeFile(join(root,'content/courses/a/b/index.md'),'---\ntitle: "讲义"\nlayout: "reader-chapter"\n---\n');
  await writeFile(join(root,'data/concepts.json'),JSON.stringify([term('one'),{...term('two',['one']),lecture:'a/b'}]));
  await writeFile(join(root,'data/knowledge.json'),JSON.stringify(schema));
  const first=await concepts(root);
  const item={...term('two',['one']),lecture:'a/b'};
  const create={version:first.version,action:'create',item};
  await assert.rejects(changeConcept(root,create),/学习笔记/);
  const second=await changeConcept(root,{version:first.version,action:'edit',id:'two',item:{...item,title:'编辑'}});
  await assert.rejects(changeConcept(root,create),{status:409});
  await assert.rejects(changeConcept(root,{version:second.version,action:'remove',id:'one'}),/仍引用/);
  const edit=await changeConcept(root,{version:second.version,action:'edit',id:'two',item:{...item,title:'改名'}});
  assert.equal(edit.items[1].title,'改名');
  const last=await changeConcept(root,{version:edit.version,action:'remove',id:'two'});
  assert.deepEqual(first.items.slice(0,1),last.items);
});

test('推导依据必须属于先修关系，不能重复或成环',()=>{
  const base=term('base');
  const result={...term('result',['base']),derivedFrom:['base']};
  validate([base,result],[],schema);
  assert.throws(()=>validate([base,{...result,requires:[]}],[],schema),/推导依据/);
  assert.throws(()=>validate([base,{...result,derivedFrom:['base','base']}],[],schema),/推导依据/);
  assert.throws(()=>validate([term('base',['result']),result],[],schema),/重复|已有关系|循环/);
});
