---
title: "集合、关系与函数"
weight: 4
description: "集合运算、幂集、笛卡尔积、等价关系、偏序，以及单射/满射/双射与可数性。"
math: true
layout: "reader-chapter"
date: 2026-12-08
draft: false
summary: "集合运算、幂集、笛卡尔积、等价关系、偏序，以及单射/满射/双射与可数性。"
---

> 本章暂为中文导读，尚未按 MCS 原文逐段翻译；后续会替换为全章译文。

## 这一讲要解决什么

集合是数学的“数据结构”。这一讲把集合运算、关系与函数统一起来，最后用**双射**比较无限集的大小：自然数、整数、有理数一样多，实数却更多。

## 集合与运算

集合是无序、不重复的元素总体。常用运算：

- 并：$A\cup B=\{x\mid x\in A\ \text{或}\ x\in B\}$；
- 交：$A\cap B=\{x\mid x\in A\ \text{且}\ x\in B\}$；
- 差：$A-B=\{x\in A\mid x\notin B\}$；
- 补：$A^c=\{x\in U\mid x\notin A\}$（相对全集 $U$）；
- 幂集：$\mathcal{P}(A)=\{B\mid B\subseteq A\}$，若 $|A|=n$，则 $|\mathcal{P}(A)|=2^n$；
- 笛卡尔积：$A\times B=\{(a,b)\mid a\in A,\ b\in B\}$。

De Morgan 对集合也成立：$(A\cup B)^c=A^c\cap B^c$，$(A\cap B)^c=A^c\cup B^c$。

## 关系

$A$ 上的二元关系是 $A\times A$ 的子集。常见性质：

- 自反：$\forall x,\ (x,x)\in R$；
- 对称：$(x,y)\in R\Rightarrow(y,x)\in R$；
- 传递：$(x,y),(y,z)\in R\Rightarrow(x,z)\in R$。

满足自反、对称、传递的关系叫**等价关系**，它把集合分成互不相交的等价类。例如“模 $m$ 同余”是 $\mathbb{Z}$ 上的等价关系，等价类就是余数类。

满足自反、反对称、传递的关系叫**偏序**。例如集合的包含关系 $\subseteq$、整数的 $\le$。偏序不要求任意两个元素可比：$\{1\}$ 与 $\{2\}$ 互相都不包含。

## 函数

函数 $f:A\to B$ 给每个 $a\in A$ 指定唯一的 $f(a)\in B$。

- **单射**（injective）：$f(a)=f(a')\Rightarrow a=a'$；
- **满射**（surjective）：$\forall b\in B,\ \exists a\in A,\ f(a)=b$；
- **双射**（bijective）：既单又满。

双射是“一一对应”，也是比较集合大小的工具：若存在 $A\to B$ 的双射，则 $|A|=|B|$。

## 可数与不可数

集合 $A$ 是**可数的**，如果存在 $A\to\mathbb{N}$ 的双射（有限集也视为可数）。可数集可以“排成一列”。

**例 1**：$\mathbb{Z}$ 可数。枚举：

$$
0,1,-1,2,-2,3,-3,\dots
$$

**例 2**：$\mathbb{N}\times\mathbb{N}$ 可数。按对角线枚举：

$$
(0,0),(1,0),(0,1),(2,0),(1,1),(0,2),\dots
$$

每个格子都被访问到，因此可以编号。

**例 3**：正有理数 $\mathbb{Q}_{>0}$ 可数。把 $p/q$ 写成最简分数，映射到 $(p,q)\in\mathbb{N}\times\mathbb{N}$；这是单射，而 $\mathbb{N}\times\mathbb{N}$ 可数，所以 $\mathbb{Q}_{>0}$ 可数。

**例 4**：实数不可数（Cantor 对角线）。假设 $(0,1)$ 可数，把实数写成小数：

$$
0.a_{11}a_{12}a_{13}\dots,\quad
0.a_{21}a_{22}a_{23}\dots,\ \dots
$$

构造 $0.b_1b_2\dots$，其中 $b_i\ne a_{ii}$ 且 $b_i\in\{1,2\}$（避开 0 与 9 的表示歧义）。这个数不在列表里，矛盾。

## 常见错误

1. **把子集当元素**：$A\subseteq B$ 与 $A\in B$ 是两件事。
2. **认为“无限”都一样大**：$\mathbb{N}$ 与 $\mathbb{R}$ 都无限，但不可数。
3. **双射只证一半**：要同时证明单射与满射。
4. **忽略小数表示歧义**：$0.999\dots=1$，对角线论证要避开 9。

## 练习

1. 证明 $|\mathcal{P}(A)|=2^{|A|}$（对 $|A|$ 归纳，或用每个元素选/不选）。
2. 证明 $\mathbb{N}\times\mathbb{N}$ 可数。
3. 证明 $[0,1]$ 与 $(0,1)$ 等势（提示：用一条分段线性双射，或先证 $[0,1]$ 与 $[0,1)$ 等势）。
4. 判断“$\subseteq$ 是 $\mathcal{P}(A)$ 上的偏序”是否正确，并说明反对称性。

{{< details "练习提示" >}}
1. 每个子集对应一个长度为 $n$ 的 0/1 向量。
2. 用对角线枚举，或证明 $\mathbb{N}\times\mathbb{N}\to\mathbb{N}$ 的单射。
3. 把 $0,1$ 分别映射到 $1/3,2/3$，其余点用平移/缩放；构造要覆盖整个区间。
4. 自反、传递显然；反对称由 $A\subseteq B$ 且 $B\subseteq A$ 推出 $A=B$。
{{< /details >}}

---

**对应教材**：*Mathematics for Computer Science* 第 4 章“Mathematical Data Types”。官方教材与视频见 [MIT 6.042J](https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/)；本读本为原创中文整理。
